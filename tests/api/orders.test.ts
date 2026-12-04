import { describe, expect, it } from "vitest";
import { GET as getOrder } from "@/app/api/orders/[id]/route";
import { POST as createOrder } from "@/app/api/orders/route";
import { call, makeProduct, makeShop, makeUser } from "./helpers";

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
