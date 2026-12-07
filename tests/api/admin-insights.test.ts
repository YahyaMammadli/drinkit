import { beforeAll, describe, expect, it } from "vitest";
import { GET as analytics } from "@/app/api/admin/analytics/route";
import { GET as customer, PATCH as blockCustomer } from "@/app/api/admin/customers/[id]/route";
import { GET as customers } from "@/app/api/admin/customers/route";
import { GET as exportCsv } from "@/app/api/admin/orders/export/route";
import { GET as history } from "@/app/api/admin/orders/history/route";
import { GET as pending } from "@/app/api/admin/orders/pending/route";
import { POST as createOrder } from "@/app/api/orders/route";
import { rotateRefreshToken, createRefreshToken } from "@/lib/auth/tokens";
import { call, db, makeProduct, makeShop, makeUser, uid } from "./helpers";

async function makeOrder(shopId: string, userId: string, opts: { total?: number; status?: "NEW" | "COMPLETED" | "CANCELLED"; name?: string } = {}) {
  const total = opts.total ?? 300;
  return db.order.create({
    data: {
      userId, shopId, pickupCode: uid().slice(0, 3).toUpperCase(), total, amount: total, status: opts.status ?? "COMPLETED",
      items: { create: [{ productName: opts.name ?? "Латте", sizeLabel: "S", options: [], unitPrice: total, quantity: 1 }] },
    },
  });
}

describe("аналитика", () => {
  let shop: { id: string };
  let other: { id: string };
  let admin: string;

  beforeAll(async () => {
    shop = await makeShop();
    other = await makeShop();
    admin = (await makeUser({ role: "ADMIN", shopId: shop.id })).token;
    const { user } = await makeUser();
    await makeOrder(shop.id, user.id, { total: 400, name: "Раф" });
    await makeOrder(shop.id, user.id, { total: 200, name: "Раф" });
    await makeOrder(shop.id, user.id, { total: 999, status: "CANCELLED" });
    await makeOrder(other.id, user.id, { total: 5000 });
  });

  it("закрыта для гостей и обычных пользователей", async () => {
    expect((await call(analytics)).status).toBe(401);
    expect((await call(analytics, { token: (await makeUser()).token })).status).toBe(403);
  });

  it("ADMIN видит только свою кофейню, отменённые не в выручке", async () => {
    const res = await call(analytics, { token: admin, path: `/api/admin/analytics?shopId=${other.id}` });
    expect(res.status).toBe(200);
    expect(res.body.shopId).toBe(shop.id);
    expect(res.body.analytics.totals).toMatchObject({ orders: 2, revenue: 600, avgCheck: 300, cancelled: 1, customers: 1 });
    expect(res.body.analytics.daily).toHaveLength(7);
    expect(res.body.analytics.topProducts[0]).toEqual({ name: "Раф", nameEn: "", nameAz: "", quantity: 2, revenue: 600 });
  });

  it("неверный период — 422", async () => {
    expect((await call(analytics, { token: admin, path: "/api/admin/analytics?days=14" })).status).toBe(422);
    expect((await call(analytics, { token: admin, path: "/api/admin/analytics?days=30" })).body.analytics.daily).toHaveLength(30);
  });

  it("SUPERADMIN без shopId видит все кофейни сразу", async () => {
    const { token } = await makeUser({ role: "SUPERADMIN" });
    const res = await call(analytics, { token });
    expect(res.body.shopId).toBeNull();
    expect(res.body.analytics.totals.revenue).toBeGreaterThanOrEqual(5600);
    expect(res.body.analytics.byShop.length).toBeGreaterThan(1);
  });
});

describe("история заказов", () => {
  let shop: { id: string };
  let admin: string;
  let anna: { id: string; email: string };
  let first: { id: string; number: number; pickupCode: string };

  beforeAll(async () => {
    shop = await makeShop();
    admin = (await makeUser({ role: "ADMIN", shopId: shop.id })).token;
    anna = (await makeUser()).user;
    const bob = (await makeUser()).user;
    first = await makeOrder(shop.id, anna.id, { total: 310 });
    await makeOrder(shop.id, anna.id, { total: 150, status: "CANCELLED" });
    await makeOrder(shop.id, bob.id, { total: 500, status: "NEW" });
  });

  const list = (query = "") => call(history, { token: admin, path: `/api/admin/orders/history${query}` });

  it("фильтр по статусу и сумма без отменённых", async () => {
    const all = await list();
    expect(all.body.total).toBe(3);
    expect(all.body.revenue).toBe(810);
    const cancelled = await list("?status=CANCELLED");
    expect(cancelled.body.orders.map((o: { total: number }) => o.total)).toEqual([150]);
  });

  it("поиск по номеру, коду и email гостя", async () => {
    expect((await list(`?q=${first.number}`)).body.orders.map((o: { id: string }) => o.id)).toContain(first.id);
    expect((await list(`?q=%E2%84%96${first.number}`)).body.orders.map((o: { id: string }) => o.id)).toContain(first.id);
    expect((await list(`?q=${first.pickupCode.toLowerCase()}`)).body.orders.map((o: { id: string }) => o.id)).toContain(first.id);
    const byEmail = await list(`?q=${encodeURIComponent(anna.email.toUpperCase())}`);
    expect(byEmail.body.total).toBe(2);
    expect(byEmail.body.orders[0].customer.email).toBe(anna.email);
  });

  it("фильтр по датам: «по» включает весь день", async () => {
    const today = new Date();
    const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    expect((await list(`?from=${key}&to=${key}`)).body.total).toBe(3);
    expect((await list("?to=2020-01-01")).body.total).toBe(0);
    expect((await list("?from=bad")).status).toBe(422);
    // несуществующая дата не превращается молча в другой месяц
    expect((await list("?from=2026-13-45")).status).toBe(422);
    expect((await list("?to=2026-02-30")).status).toBe(422);
  });


  it("CSV: те же фильтры, BOM и экранирование", async () => {
    const req = new Request(`http://test/api/admin/orders/export?status=COMPLETED`, { headers: { authorization: `Bearer ${admin}`, "x-locale": "ru" } });
    const res = await exportCsv(req, {} as never);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toMatch(/attachment; filename="drinkit-orders-\d{4}-\d{2}-\d{2}\.csv"/);
    const bytes = new Uint8Array(await res.arrayBuffer());
    // BOM, чтобы Excel узнал UTF-8 (res.text() его съедает — проверяем байты)
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith("Номер;Дата;")).toBe(true);
    const lines = text.trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain(`${first.number};`);
    expect(lines[1]).toContain(";Выдан;");
    expect(lines[1].endsWith(";310;310;RUB")).toBe(true);
  });

  it("CSV без входа — 401", async () => {
    const res = await exportCsv(new Request("http://test/api/admin/orders/export"), {} as never);
    expect(res.status).toBe(401);
  });
});

describe("новые заказы для уведомлений", () => {
  it("только NEW в кофейнях сотрудника", async () => {
    const shop = await makeShop();
    const other = await makeShop();
    const { token } = await makeUser({ role: "ADMIN", shopId: shop.id });
    const { user } = await makeUser();
    const fresh = await makeOrder(shop.id, user.id, { status: "NEW", total: 250 });
    await makeOrder(shop.id, user.id, { status: "COMPLETED" });
    await makeOrder(other.id, user.id, { status: "NEW" });
    const res = await call(pending, { token });
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.byShop).toEqual({ [shop.id]: 1 });
    expect(res.body.latest).toEqual([{ id: fresh.id, number: fresh.number, total: 250, amount: 250, currency: "RUB", shop: expect.any(String) }]);
    expect((await call(pending, { token: (await makeUser()).token })).status).toBe(403);
  });
});

describe("клиенты", () => {
  it("только SUPERADMIN", async () => {
    const shop = await makeShop();
    const admin = await makeUser({ role: "ADMIN", shopId: shop.id });
    expect((await call(customers, { token: admin.token })).status).toBe(403);
    expect((await call(blockCustomer, { method: "PATCH", body: { blocked: true }, token: admin.token, params: { id: admin.user.id } })).status).toBe(403);
  });

  it("список с суммой покупок, поиск и фильтры", async () => {
    const { token } = await makeUser({ role: "SUPERADMIN" });
    const shop = await makeShop();
    const { user } = await makeUser();
    await makeOrder(shop.id, user.id, { total: 300 });
    await makeOrder(shop.id, user.id, { total: 200 });
    await makeOrder(shop.id, user.id, { total: 900, status: "CANCELLED" });
    const res = await call(customers, { token, path: `/api/admin/customers?q=${encodeURIComponent(user.email)}` });
    expect(res.status).toBe(200);
    expect(res.body.customers).toHaveLength(1);
    expect(res.body.customers[0]).toMatchObject({ id: user.id, orders: 2, spent: 500, verified: true, blockedAt: null });

    const unverified = await makeUser({ verified: false });
    const list = await call(customers, { token, path: `/api/admin/customers?filter=unverified&q=${encodeURIComponent(unverified.user.email)}` });
    expect(list.body.customers.map((c: { id: string }) => c.id)).toEqual([unverified.user.id]);
    expect((await call(customers, { token, path: "/api/admin/customers?filter=nope" })).status).toBe(422);

    const card = await call(customer, { token, params: { id: user.id } });
    expect(card.body.customer.recentOrders).toHaveLength(3);
    expect((await call(customer, { token, params: { id: "missing" } })).status).toBe(404);
  });

  it("блокировка: нельзя заказать и обновить сессию; разблокировка возвращает доступ", async () => {
    const su = await makeUser({ role: "SUPERADMIN" });
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const guest = await makeUser();
    const refresh = await createRefreshToken(guest.user.id);
    const order = () =>
      call(createOrder, { token: guest.token, body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] } });

    const blocked = await call(blockCustomer, { method: "PATCH", body: { blocked: true }, token: su.token, params: { id: guest.user.id } });
    expect(blocked.status).toBe(200);
    expect(blocked.body.customer.blockedAt).not.toBeNull();
    // access-токен ещё жив, но заказ не пройдёт
    expect(await order()).toMatchObject({ status: 403, body: { error: { code: "ACCOUNT_BLOCKED" } } });
    // все refresh-токены отозваны
    await expect(rotateRefreshToken(refresh.token)).rejects.toMatchObject({ status: 401 });
    const fresh = await createRefreshToken(guest.user.id);
    await expect(rotateRefreshToken(fresh.token)).rejects.toMatchObject({ code: "ACCOUNT_BLOCKED" });

    const unblocked = await call(blockCustomer, { method: "PATCH", body: { blocked: false }, token: su.token, params: { id: guest.user.id } });
    expect(unblocked.body.customer.blockedAt).toBeNull();
    expect((await order()).status).toBe(201);
  });

  it("сотрудника заблокировать нельзя", async () => {
    const su = await makeUser({ role: "SUPERADMIN" });
    const shop = await makeShop();
    const admin = await makeUser({ role: "ADMIN", shopId: shop.id });
    const res = await call(blockCustomer, { method: "PATCH", body: { blocked: true }, token: su.token, params: { id: admin.user.id } });
    expect(res).toMatchObject({ status: 409, body: { error: { code: "CUSTOMER_IS_STAFF" } } });
    expect((await call(blockCustomer, { method: "PATCH", body: { blocked: "yes" }, token: su.token, params: { id: admin.user.id } })).status).toBe(422);
  });
});

describe("устаревшая роль в токене", () => {
  it("снятый с роли сотрудник сразу теряет доступ, даже со старым токеном", async () => {
    const shop = await makeShop();
    const { user, token } = await makeUser({ role: "ADMIN", shopId: shop.id });
    expect((await call(pending, { token })).status).toBe(200);
    await db.user.update({ where: { id: user.id }, data: { role: "USER", shopId: null } });
    expect(await call(pending, { token })).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN" } } });
  });

  it("переведённый в другую кофейню видит уже новую", async () => {
    const [a, b] = [await makeShop(), await makeShop()];
    const { user, token } = await makeUser({ role: "ADMIN", shopId: a.id });
    await db.user.update({ where: { id: user.id }, data: { shopId: b.id } });
    expect((await call(analytics, { token })).body.shopId).toBe(b.id);
  });
});
