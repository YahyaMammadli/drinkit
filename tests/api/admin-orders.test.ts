import { beforeAll, describe, expect, it } from "vitest";
import { PATCH as setStatus } from "@/app/api/admin/orders/[id]/route";
import { GET as board } from "@/app/api/admin/orders/route";
import { call, db, makeProduct, makeShop, makeUser } from "./helpers";

async function makeOrder(shopId: string, total = 300) {
  const { user } = await makeUser();
  const { product } = await makeProduct();
  return db.order.create({
    data: {
      userId: user.id, shopId, pickupCode: "123", total, amount: total,
      items: { create: [{ productId: product.id, productName: product.name, sizeLabel: "S", options: [], unitPrice: total, quantity: 1 }] },
    },
  });
}

describe("доска заказов", () => {
  let shop: { id: string };
  let other: { id: string };
  let admin: string;

  beforeAll(async () => {
    shop = await makeShop();
    other = await makeShop();
    admin = (await makeUser({ role: "ADMIN", shopId: shop.id })).token;
  });

  it("гостю и обычному пользователю закрыта", async () => {
    expect((await call(board)).status).toBe(401);
    expect((await call(board, { token: (await makeUser()).token })).status).toBe(403);
  });

  it("ADMIN видит только свою кофейню, даже если просит чужую", async () => {
    const mine = await makeOrder(shop.id);
    await makeOrder(other.id);
    const res = await call(board, { token: admin, path: `/api/admin/orders?shopId=${other.id}` });
    expect(res.status).toBe(200);
    expect(res.body.shopId).toBe(shop.id);
    expect(res.body.shops).toHaveLength(1);
    expect(res.body.orders.map((o: { id: string }) => o.id)).toContain(mine.id);
    expect(res.body.orders.every((o: { shop: { id: string } }) => o.shop.id === shop.id)).toBe(true);
  });

  it("SUPERADMIN выбирает кофейню параметром", async () => {
    const { token } = await makeUser({ role: "SUPERADMIN" });
    const res = await call(board, { token, path: `/api/admin/orders?shopId=${other.id}` });
    expect(res.body.shopId).toBe(other.id);
    expect(res.body.shops.length).toBeGreaterThan(1);
  });

  it("ADMIN без кофейни получает пустую доску", async () => {
    const { token } = await makeUser({ role: "ADMIN" });
    expect((await call(board, { token })).body).toMatchObject({ shopId: null, orders: [] });
  });

  it("статистика за сегодня не учитывает отменённые", async () => {
    const fresh = await makeShop();
    const { token } = await makeUser({ role: "ADMIN", shopId: fresh.id });
    await makeOrder(fresh.id, 200);
    const cancelled = await makeOrder(fresh.id, 1000);
    await db.order.update({ where: { id: cancelled.id }, data: { status: "CANCELLED" } });
    expect((await call(board, { token })).body.stats).toEqual({ count: 1, revenue: 200, avgCheck: 200 });
  });
});

describe("смена статуса", () => {
  it("только вперёд по цепочке; из финального статуса — никуда", async () => {
    const shop = await makeShop();
    const { token } = await makeUser({ role: "ADMIN", shopId: shop.id });
    const order = await makeOrder(shop.id);
    const move = (status: string) => call(setStatus, { method: "PATCH", token, params: { id: order.id }, body: { status } });

    expect(await move("READY")).toMatchObject({ status: 409, body: { error: { code: "STATUS_TRANSITION" } } });
    for (const s of ["PREPARING", "READY", "COMPLETED"]) {
      const r = await move(s);
      expect(r.status).toBe(200);
      expect(r.body.order.status).toBe(s);
    }
    expect((await move("CANCELLED")).status).toBe(409);
  });

  it("отменить можно активный заказ", async () => {
    const shop = await makeShop();
    const { token } = await makeUser({ role: "ADMIN", shopId: shop.id });
    const order = await makeOrder(shop.id);
    const r = await call(setStatus, { method: "PATCH", token, params: { id: order.id }, body: { status: "CANCELLED" } });
    expect(r.body.order).toMatchObject({ status: "CANCELLED", customer: { name: expect.any(String) } });
  });

  it("отмена заказа, оплаченного картой, отмечает возврат", async () => {
    const shop = await makeShop();
    const { token } = await makeUser({ role: "ADMIN", shopId: shop.id });
    const order = await makeOrder(shop.id);
    await db.order.update({
      where: { id: order.id },
      data: { paymentMethod: "CARD", payment: { create: { amount: 300, cardBrand: "MIR", cardLast4: "0004", cardExpMonth: 12, cardExpYear: 2030 } } },
    });
    const r = await call(setStatus, { method: "PATCH", token, params: { id: order.id }, body: { status: "CANCELLED" } });
    expect(r.body.order.payment).toEqual({ method: "CARD", status: "REFUNDED", cardBrand: "MIR", cardLast4: "0004" });
  });

  it("ADMIN чужой кофейни получает 404", async () => {
    const shop = await makeShop();
    const order = await makeOrder(shop.id);
    const { token } = await makeUser({ role: "ADMIN", shopId: (await makeShop()).id });
    const r = await call(setStatus, { method: "PATCH", token, params: { id: order.id }, body: { status: "PREPARING" } });
    expect(r).toMatchObject({ status: 404, body: { error: { code: "ORDER_NOT_FOUND" } } });
  });

  it("неизвестный статус — ошибка валидации", async () => {
    const shop = await makeShop();
    const { token } = await makeUser({ role: "ADMIN", shopId: shop.id });
    const order = await makeOrder(shop.id);
    expect((await call(setStatus, { method: "PATCH", token, params: { id: order.id }, body: { status: "LOST" } })).status).toBe(422);
  });
});
