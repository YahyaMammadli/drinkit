import { expect, test, type Page } from "@playwright/test";

const SUPERADMIN = { email: process.env.SUPERADMIN_EMAIL ?? "", password: process.env.SUPERADMIN_PASSWORD ?? "" };

async function pick(page: Page, list: RegExp, option: RegExp | string) {
  await page.getByRole("combobox", { name: list }).first().click();
  await page.getByRole("option", { name: option }).click();
}

test.describe("гость", () => {
  test("корень ведёт на язык браузера", async ({ browser }) => {
    const en = await browser.newContext({ locale: "en-US" });
    const page = await en.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await expect(page).toHaveTitle(/coffee without the queue/);
    await en.close();
  });

  test("главная ведёт в меню", async ({ page }) => {
    await page.goto("/ru");
    await expect(page).toHaveTitle(/кофе без очереди/);
    await page.getByRole("link", { name: /Открыть меню/ }).first().click();
    await expect(page).toHaveURL(/\/ru\/menu$/);
    await expect(page.getByRole("heading", { level: 1, name: "Меню" })).toBeVisible();
  });

  test("меню → карточка напитка → корзина", async ({ page }) => {
    await page.goto("/ru/menu");
    await page.getByRole("button", { name: /Капучино/ }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Капучино" })).toBeVisible();
    await dialog.getByRole("button", { name: "Больше" }).click();
    await dialog.getByRole("button", { name: /В корзину/ }).click();

    await page.goto("/ru/cart");
    await expect(page.getByRole("heading", { name: "Корзина" })).toBeVisible();
    await expect(page.getByText("Капучино").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Войти и оформить/ }).or(page.getByRole("button", { name: /Войти и оформить/ }))).toBeVisible();
  });

  test("тёмная тема сохраняется после перезагрузки", async ({ page }) => {
    await page.goto("/ru");
    await pick(page, /Тема/, /Тёмная/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("смена валюты пересчитывает цены", async ({ page }) => {
    await page.goto("/ru/menu");
    await pick(page, /Валюта/, /USD/);
    await expect(page.locator("#menu").getByText(/\d[\d\s.,]*\s?\$|\$\s?\d/).first()).toBeVisible();
  });

  test("переключение языка меняет адрес и тексты", async ({ page }) => {
    await page.goto("/ru/cart");
    await pick(page, /Язык/, "Azərbaycanca");
    await expect(page).toHaveURL(/\/az\/cart$/);
    await expect(page.getByRole("heading", { name: "Səbət" })).toBeVisible();
  });

  test("админка закрыта: редирект на вход", async ({ page }) => {
    await page.goto("/ru/admin");
    await expect(page).toHaveURL(/\/ru\/login\?callbackUrl=%2Fru%2Fadmin/);
  });
});

async function loginAsSuperadmin(page: Page, callbackUrl: string) {
  await page.goto(`/ru/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  await page.waitForLoadState("networkidle");
  const email = page.getByLabel("Email");
  const password = page.getByLabel("Пароль", { exact: true });
  await expect(async () => {
    await email.fill(SUPERADMIN.email);
    await password.fill(SUPERADMIN.password);
    await page.waitForTimeout(150);
    await expect(email).toHaveValue(SUPERADMIN.email, { timeout: 0 });
    await expect(password).toHaveValue(SUPERADMIN.password, { timeout: 0 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("button", { name: "Войти", exact: true }).click();
}

test.describe("суперадмин", () => {
  test.skip(!SUPERADMIN.email || !SUPERADMIN.password, "нужны SUPERADMIN_EMAIL и SUPERADMIN_PASSWORD");

  test("вход → доска заказов → меню → валюты", async ({ page }) => {
    await loginAsSuperadmin(page, "/ru/admin");

    await expect(page).toHaveURL(/\/ru\/admin$/);
    await expect(page.getByRole("heading", { name: "Заказы" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Новые" })).toBeVisible();

    await page.getByRole("link", { name: "Меню" }).click();
    await expect(page.getByRole("heading", { name: "Меню", exact: true })).toBeVisible();
    await expect(page.getByRole("switch", { name: "В наличии: Капучино", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Валюты" }).click();
    await expect(page.getByRole("heading", { name: "Валюты и курсы" })).toBeVisible();
    await expect(page.getByLabel(/Курс: ₽ за 1 USD/)).toBeVisible();
  });

  test("зимняя тема: включить → снег и снеговик на сайте → выключить", async ({ page }) => {
    await loginAsSuperadmin(page, "/ru/admin/design");
    await expect(page.getByRole("heading", { name: "Дизайн сайта" })).toBeVisible();
    const toggle = page.getByRole("switch", { name: "Зимняя тема сайта" });
    if (await toggle.isChecked()) await toggle.click();
    await expect(toggle).not.toBeChecked();

    await toggle.click();
    await expect(page.getByText("Зимняя тема включена")).toBeVisible();

    await page.goto("/ru");
    await expect(page.getByRole("heading", { name: "Зима в каждой чашке" })).toBeVisible();
    await expect(page.getByRole("timer")).toBeVisible();
    const snowman = page.getByRole("button", { name: /Снеговик/ });
    await snowman.click();
    await expect(page.getByRole("status").filter({ hasText: /./ })).toBeVisible();

    await page.goto("/ru/admin/design");
    await page.getByRole("switch", { name: "Зимняя тема сайта" }).click();
    await expect(page.getByText("Зимняя тема выключена")).toBeVisible();
    await page.goto("/ru");
    await expect(page.getByRole("heading", { name: /твой новый кофейный ритуал/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Снеговик/ })).toHaveCount(0);
  });

  test("зимнее меню включается переключателем в разделе «Меню»", async ({ page }) => {
    await loginAsSuperadmin(page, "/ru/admin/menu");
    const winter = page.getByRole("switch", { name: "Зимнее меню" });
    if (await winter.isChecked()) await winter.click();
    await expect(winter).not.toBeChecked();
    await expect(page.getByRole("switch", { name: "Постоянное меню" })).toBeChecked();

    await page.goto("/ru/menu");
    await expect(page.getByRole("button", { name: /Капучино/ }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Пряничный раф/ })).toHaveCount(0);

    await page.goto("/ru/admin/menu");
    await page.getByRole("switch", { name: "Зимнее меню" }).click();
    await expect(page.getByText("«Зимнее меню» включено на сайте")).toBeVisible();
    await page.goto("/ru/menu");
    await expect(page.getByRole("button", { name: /Пряничный раф/ })).toBeVisible();

    await page.goto("/ru/admin/menu");
    await page.getByRole("switch", { name: "Зимнее меню" }).click();
    await expect(page.getByText("«Зимнее меню» выключено")).toBeVisible();
  });

  test("зимняя админка включается отдельно от сайта", async ({ page }) => {
    await loginAsSuperadmin(page, "/ru/admin/design");
    const site = page.getByRole("switch", { name: "Зимняя тема сайта" });
    const admin = page.getByRole("switch", { name: "Зимняя админка" });
    if (await site.isChecked()) await site.click();
    await expect(site).not.toBeChecked();
    if (await admin.isChecked()) await admin.click();
    await expect(admin).not.toBeChecked();

    await admin.click();
    await expect(page.getByText("Зимнее оформление админки включено")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-season", "winter");
    await expect(page.getByText(/С наступающим|С Новым годом/)).toBeVisible();

    await page.goto("/ru");
    await expect(page.getByRole("heading", { name: /твой новый кофейный ритуал/ })).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-season", "winter");

    await page.goto("/ru/admin/design");
    await expect(page.locator("html")).toHaveAttribute("data-season", "winter");
    await page.getByRole("switch", { name: "Зимняя админка" }).click();
    await expect(page.getByText("Зимнее оформление админки выключено")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-season", "winter");
  });

  test("аналитика, история и клиенты открываются у суперадмина", async ({ page }) => {
    await loginAsSuperadmin(page, "/ru/admin/analytics");
    await expect(page.getByRole("heading", { name: "Аналитика" })).toBeVisible();
    await page.getByRole("radio", { name: "30 дней" }).click();
    await expect(page.getByRole("radio", { name: "30 дней" })).toHaveAttribute("aria-checked", "true");

    await page.getByRole("link", { name: "История" }).click();
    await expect(page.getByRole("heading", { name: "История заказов" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Скачать CSV" })).toHaveAttribute("href", /^\/api\/admin\/orders\/export/);

    await page.getByRole("link", { name: "Клиенты" }).click();
    await expect(page.getByRole("heading", { name: "Клиенты" })).toBeVisible();
    await page.getByRole("button", { name: /^Уведомления/ }).click();
    await expect(page.getByRole("switch", { name: "Звук и уведомления на компьютере" })).toBeVisible();
  });
});
