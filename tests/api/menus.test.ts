import { afterAll, describe, expect, it } from "vitest";
import { GET as getSwitches, PUT as setSwitch } from "@/app/api/admin/menus/route";
import { POST as createOrder } from "@/app/api/orders/route";
import { MENU_DEFAULTS } from "@/lib/menu/kinds";
import { getMenu } from "@/lib/menu/queries";
import { call, db, makeProduct, makeShop, makeUser } from "./helpers";

// Переключатели глобальные — после тестов возвращаем значения по умолчанию
afterAll(async () => {
  await db.menuSwitch.deleteMany();
});

const inMenu = async (productId: string) => (await getMenu("ru")).some((c) => c.products.some((p) => p.id === productId));

describe("переключатели меню", () => {
  it("по умолчанию включено только постоянное меню", async () => {
    await db.menuSwitch.deleteMany();
    const admin = await makeUser({ role: "ADMIN", shopId: (await makeShop()).id });
    expect((await call(getSwitches, { token: admin.token })).body.switches).toEqual(MENU_DEFAULTS);
    expect((await call(getSwitches, { token: (await makeUser()).token })).status).toBe(403);
  });

  it("сезонные меню переключает админ, постоянное — только суперадмин", async () => {
    const admin = await makeUser({ role: "ADMIN", shopId: (await makeShop()).id });
    const su = await makeUser({ role: "SUPERADMIN" });
    const put = (token: string, kind: string, enabled: boolean) => call(setSwitch, { method: "PUT", token, body: { kind, enabled } });

    expect((await put((await makeUser()).token, "WINTER", true)).status).toBe(403);
    expect(await put(admin.token, "AUTUMN", true)).toMatchObject({ status: 422 });

    for (const kind of ["WINTER", "SUMMER", "EXPERIMENTAL"]) {
      const on = await put(admin.token, kind, true);
      expect(on.status).toBe(200);
      expect(on.body.switches[kind]).toBe(true);
      expect((await put(admin.token, kind, false)).body.switches[kind]).toBe(false);
    }

    expect(await put(admin.token, "PERMANENT", false)).toMatchObject({ status: 403, body: { error: { code: "MENU_SUPERADMIN_ONLY" } } });
    expect((await put(su.token, "PERMANENT", false)).body.switches.PERMANENT).toBe(false);
    expect((await put(su.token, "PERMANENT", true)).body.switches.PERMANENT).toBe(true);
  });

  it("позиции выключенного меню не видны и не продаются", async () => {
    await db.menuSwitch.deleteMany();
    const su = await makeUser({ role: "SUPERADMIN" });
    const shop = await makeShop();
    const { token } = await makeUser();
    const { product, sizes, milk } = await makeProduct({ menu: "WINTER" });
    const regular = await makeProduct();
    const order = () =>
      call(createOrder, { token, body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] } });

    expect(await inMenu(product.id)).toBe(false);
    expect(await inMenu(regular.product.id)).toBe(true);
    expect(await order()).toMatchObject({ status: 409, body: { error: { code: "PRODUCT_UNAVAILABLE" } } });

    await call(setSwitch, { method: "PUT", token: su.token, body: { kind: "WINTER", enabled: true } });
    expect(await inMenu(product.id)).toBe(true);
    expect((await getMenu("ru")).flatMap((c) => c.products).find((p) => p.id === product.id)?.menu).toBe("WINTER");
    expect((await order()).status).toBe(201);

    // постоянное выключено — обычные позиции пропадают, зимние остаются
    await call(setSwitch, { method: "PUT", token: su.token, body: { kind: "PERMANENT", enabled: false } });
    expect(await inMenu(regular.product.id)).toBe(false);
    expect(await inMenu(product.id)).toBe(true);
    await db.menuSwitch.deleteMany();
  });
});
