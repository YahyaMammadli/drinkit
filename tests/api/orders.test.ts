import { describe, expect, it } from "vitest";
import { GET as getOrder } from "@/app/api/orders/[id]/route";
import { POST as createOrder } from "@/app/api/orders/route";
import { call, db, makeProduct, makeShop, makeUser } from "./helpers";

describe("оформление заказа", () => {
  it("гостю — 401, без подтверждённой почты — 403", async () => {
    const shop = await makeShop();
    const body = { shopId: shop.id, items: [] };
    expect((await call(createOrder, { body })).status).toBe(401);
    const { token } = await makeUser({ verified: false });
    expect(await call(createOrder, { body, token })).toMatchObject({ status: 403, body: { error: { code: "EMAIL_NOT_VERIFIED" } } });
  });

  it("цена считается на сервере по базе, а не по данным клиента", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const { token } = await makeUser();
    const res = await call(createOrder, {
      token,
      body: {
        shopId: shop.id,
        comment: "  без сахара ",
        items: [{ productId: product.id, sizeId: sizes[1].id, optionIds: [milk[1].id], quantity: 2, price: 1 }],
      },
    });
    expect(res.status).toBe(201);
    expect(res.body.order).toMatchObject({ status: "NEW", total: (300 + 60) * 2, comment: "без сахара" });
    expect(res.body.order.items[0]).toMatchObject({ sizeLabel: "M", unitPrice: 360, quantity: 2 });
    expect(res.body.order.pickupCode).toMatch(/^[ABCEHKMPTX234679]{3}$/); // без похожих символов (0/O, 1/I)
  });

  it("сумма в корзине устарела — 409 PRICE_CHANGED, заказ не создаётся", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const { token, user } = await makeUser();
    const items = [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }];
    const res = await call(createOrder, { token, body: { shopId: shop.id, items, expectedTotal: 1 } });
    expect(res).toMatchObject({ status: 409, body: { error: { code: "PRICE_CHANGED" } } });
    expect(await db.order.count({ where: { userId: user.id } })).toBe(0);
    const ok = await call(createOrder, { token, body: { shopId: shop.id, items, expectedTotal: res.body.error.total } });
    expect(ok.status).toBe(201);
  });

  it("заказ в выбранной валюте: сумма по курсу на момент оформления, выручка — в рублях", async () => {
    const code = "AZN";
    await db.currency.upsert({ where: { code }, create: { code, symbol: "₼", rate: 50 }, update: { rate: 50, enabled: true } });
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const { token } = await makeUser();
    const items = [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }];
    const res = await call(createOrder, { token, body: { shopId: shop.id, items, currency: code, expectedTotal: 5 } });
    expect(res.status).toBe(201);
    expect(res.body.order).toMatchObject({ total: 250, currency: code, rate: 50, amount: 5 });

    // Курс поменяли — старый заказ не меняется, а новый с прежней суммой не пройдёт
    await db.currency.update({ where: { code }, data: { rate: 60 } });
    const again = await call(getOrder, { token, params: { id: res.body.order.id } });
    expect(again.body.order.amount).toBe(5);
    const stale = await call(createOrder, { token, body: { shopId: shop.id, items, currency: code, expectedTotal: 5 } });
    expect(stale).toMatchObject({ status: 409, body: { error: { code: "PRICE_CHANGED", total: 4.17 } } });

    await db.currency.update({ where: { code }, data: { enabled: false } });
    const off = await call(createOrder, { token, body: { shopId: shop.id, items, currency: code } });
    expect(off).toMatchObject({ status: 409, body: { error: { code: "CURRENCY_UNAVAILABLE" } } });
  });

  it("кофейня не принимает заказы — 409 SHOP_CLOSED", async () => {
    const shop = await makeShop(false);
    const { product, sizes, milk } = await makeProduct();
    const { token } = await makeUser();
    const res = await call(createOrder, { token, body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] } });
    expect(res).toMatchObject({ status: 409, body: { error: { code: "SHOP_CLOSED" } } });
  });

  it("позиция на стопе — 409 с понятной причиной на языке запроса", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct({ isAvailable: false });
    const { token } = await makeUser();
    const res = await call(createOrder, {
      token,
      locale: "en",
      body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] },
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ITEM_INVALID");
    expect(res.body.error.message).toContain(product.name);
  });

  it("позиция из скрытой категории не продаётся", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct({ hidden: true });
    const { token } = await makeUser();
    const res = await call(createOrder, { token, body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] } });
    expect(res).toMatchObject({ status: 409, body: { error: { code: "PRODUCT_UNAVAILABLE" } } });
  });
});

describe("оплата картой (заглушка)", () => {
  const card = { number: "4242 4242 4242 4242", expiry: "12/30", cvc: "123" };

  it("карта по Луну — заказ оплачен, в базе только система, последние 4 цифры и срок", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const { token } = await makeUser();
    const res = await call(createOrder, {
      token,
      body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }], payment: { method: "CARD", card } },
    });
    expect(res.status).toBe(201);
    expect(res.body.order.payment).toEqual({ method: "CARD", status: "PAID", cardBrand: "VISA", cardLast4: "4242" });
    const saved = await db.payment.findUniqueOrThrow({ where: { orderId: res.body.order.id } });
    expect(saved).toMatchObject({ currency: "RUB", cardExpMonth: 12, cardExpYear: 2030 });
    expect(Number(saved.amount)).toBe(res.body.order.amount);
    expect(JSON.stringify(saved)).not.toContain("4242424242424242");
    expect(JSON.stringify(saved)).not.toContain("123");
  });

  it("номер не проходит Луна — 422 с ошибкой поля, заказ не создаётся", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const { token } = await makeUser();
    const before = await db.order.count();
    const res = await call(createOrder, {
      token,
      body: {
        shopId: shop.id,
        items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }],
        payment: { method: "CARD", card: { ...card, number: "4242 4242 4242 4241" } },
      },
    });
    expect(res.status).toBe(422);
    expect(res.body.error.fields["payment.card.number"]).toBe("Проверьте номер карты");
    expect(await db.order.count()).toBe(before);
  });

  it("без способа оплаты — при получении", async () => {
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const { token } = await makeUser();
    const res = await call(createOrder, { token, body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] } });
    expect(res.body.order.payment).toEqual({ method: "ON_PICKUP" });
  });
});

describe("кто видит заказ", () => {
  it("владелец, ADMIN своей кофейни и SUPERADMIN; остальным — 404", async () => {
    const shop = await makeShop();
    const other = await makeShop();
    const { product, sizes, milk } = await makeProduct();
    const owner = await makeUser();
    const created = await call(createOrder, {
      token: owner.token,
      body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] },
    });
    const params = { id: created.body.order.id };

    const status = async (token: string) => (await call(getOrder, { token, params })).status;
    expect(await status(owner.token)).toBe(200);
    expect(await status((await makeUser({ role: "ADMIN", shopId: shop.id })).token)).toBe(200);
    expect(await status((await makeUser({ role: "SUPERADMIN" })).token)).toBe(200);
    expect(await status((await makeUser()).token)).toBe(404);
    expect(await status((await makeUser({ role: "ADMIN", shopId: other.id })).token)).toBe(404);
  });
});
