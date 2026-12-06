import { afterAll, describe, expect, it } from "vitest";
import { GET as adminSite, PUT as setSite } from "@/app/api/admin/site/route";
import { GET as publicSite } from "@/app/api/site/route";
import { POST as createOrder } from "@/app/api/orders/route";
import { getMenu } from "@/lib/menu/queries";
import { call, db, makeProduct, makeShop, makeUser } from "./helpers";

// Настройка глобальная — после тестов возвращаем обычную тему
afterAll(async () => {
  await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: { winterMode: false, adminWinterMode: false } });
});

describe("зимняя тема", () => {
  it("включает и выключает только SUPERADMIN, читать может кто угодно", async () => {
    const body = { winterMode: true };
    expect((await call(setSite, { method: "PUT", body })).status).toBe(401);
    const admin = await makeUser({ role: "ADMIN" });
    expect(await call(setSite, { method: "PUT", body, token: admin.token })).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN" } } });
    expect((await call(adminSite, { token: admin.token })).status).toBe(403);

    const su = await makeUser({ role: "SUPERADMIN" });
    expect(await call(setSite, { method: "PUT", body: { winterMode: "yes" }, token: su.token })).toMatchObject({ status: 422 });

    expect(await call(setSite, { method: "PUT", body: {}, token: su.token })).toMatchObject({ status: 422 });
    await call(setSite, { method: "PUT", body: { winterMode: false, adminWinterMode: false }, token: su.token });

    const on = await call(setSite, { method: "PUT", body, token: su.token });
    expect(on.status).toBe(200);
    expect(on.body.settings).toEqual({ winterMode: true, adminWinterMode: false });
    expect((await call(publicSite)).body).toEqual({ winterMode: true, adminWinterMode: false });

    const off = await call(setSite, { method: "PUT", body: { winterMode: false }, token: su.token });
    expect(off.body.settings).toEqual({ winterMode: false, adminWinterMode: false });
  });

  it("зимнее оформление админки включается отдельно от сайта", async () => {
    const su = await makeUser({ role: "SUPERADMIN" });
    await call(setSite, { method: "PUT", body: { winterMode: false, adminWinterMode: false }, token: su.token });
    const res = await call(setSite, { method: "PUT", body: { adminWinterMode: true }, token: su.token });
    expect(res.body.settings).toEqual({ winterMode: false, adminWinterMode: true });
    expect((await call(publicSite)).body).toEqual({ winterMode: false, adminWinterMode: true });
    // зимнее меню для гостей от этого не появляется
    const { product } = await makeProduct({ winterOnly: true });
    expect((await getMenu()).some((c) => c.id === product.categoryId)).toBe(false);
    await call(setSite, { method: "PUT", body: { adminWinterMode: false }, token: su.token });
  });

  it("зимние категории видны и продаются только зимой, и тогда идут первыми", async () => {
    const su = await makeUser({ role: "SUPERADMIN" });
    const shop = await makeShop();
    const { product, sizes, milk } = await makeProduct({ winterOnly: true });
    const { token } = await makeUser();
    const order = () =>
      call(createOrder, { token, body: { shopId: shop.id, items: [{ productId: product.id, sizeId: sizes[0].id, optionIds: [milk[0].id], quantity: 1 }] } });

    await call(setSite, { method: "PUT", body: { winterMode: false }, token: su.token });
    expect((await getMenu()).some((c) => c.id === product.categoryId)).toBe(false);
    expect(await order()).toMatchObject({ status: 409, body: { error: { code: "PRODUCT_UNAVAILABLE" } } });

    await call(setSite, { method: "PUT", body: { winterMode: true }, token: su.token });
    const menu = await getMenu();
    expect(menu.some((c) => c.id === product.categoryId)).toBe(true);
    const firstRegular = menu.findIndex((c) => !c.winterOnly);
    expect(menu.findLastIndex((c) => c.winterOnly)).toBeLessThan(firstRegular === -1 ? Infinity : firstRegular);
    expect((await order()).status).toBe(201);

    const view = await call(adminSite, { token: su.token });
    expect(view.body.winterCategories.some((c: { id: string }) => c.id === product.categoryId)).toBe(true);
  });
});
