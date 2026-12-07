import { describe, expect, it } from "vitest";
import { DELETE as revoke, PATCH as moveAdmin } from "@/app/api/admin/admins/[id]/route";
import { POST as assign } from "@/app/api/admin/admins/route";
import { DELETE as deleteShop, PATCH as patchShop } from "@/app/api/admin/shops/[id]/route";
import { GET as listShops, POST as createShop } from "@/app/api/admin/shops/route";
import { createRefreshToken } from "@/lib/auth/tokens";
import { call, db, makeShop, makeUser, uid } from "./helpers";

const superToken = async () => (await makeUser({ role: "SUPERADMIN" })).token;

describe("кофейни", () => {
  it("только SUPERADMIN", async () => {
    const { token } = await makeUser({ role: "ADMIN", shopId: (await makeShop()).id });
    expect((await call(listShops, { token })).status).toBe(403);
  });

  it("создание, приём заказов, удаление пустой; с заказами — 409", async () => {
    const token = await superToken();
    const name = `Кофейня ${uid()}`;
    const created = await call(createShop, { token, body: { name, address: "Арбат, 10", openingHours: "09:00–21:00" } });
    expect(created.status).toBe(201);
    const shop = created.body.shops.find((s: { name: string }) => s.name === name);
    expect(shop).toMatchObject({ acceptsOrders: true, adminCount: 0, orderCount: 0 });

    const off = await call(patchShop, { method: "PATCH", token, params: { id: shop.id }, body: { acceptsOrders: false } });
    expect(off.body.shops.find((s: { id: string }) => s.id === shop.id).acceptsOrders).toBe(false);

    const { user } = await makeUser();
    await db.order.create({ data: { userId: user.id, shopId: shop.id, pickupCode: "1", total: 100, amount: 100 } });
    expect((await call(deleteShop, { method: "DELETE", token, params: { id: shop.id } })).body.error.code).toBe("SHOP_HAS_ORDERS");

    const empty = await makeShop();
    expect((await call(deleteShop, { method: "DELETE", token, params: { id: empty.id } })).status).toBe(200);
  });

  it("пустые поля — ошибки валидации", async () => {
    const r = await call(createShop, { token: await superToken(), body: { name: "", address: "", openingHours: "" } });
    expect(r.status).toBe(422);
    expect(Object.keys(r.body.error.fields).sort()).toEqual(["address", "name", "openingHours"]);
  });
});

describe("администраторы", () => {
  it("назначить можно только существующего пользователя с подтверждённой почтой", async () => {
    const token = await superToken();
    const shop = await makeShop();
    const code = async (email: string) => (await call(assign, { token, body: { email, shopId: shop.id } })).body.error?.code;

    expect(await code(`nobody-${uid()}@drinkit.test`)).toBe("USER_NOT_FOUND");
    expect(await code((await makeUser({ verified: false })).user.email)).toBe("USER_NOT_VERIFIED");
    expect(await code((await makeUser({ role: "SUPERADMIN" })).user.email)).toBe("SUPERADMIN_LOCKED");
  });

  it("назначение, перевод и снятие роли завершают сессии пользователя", async () => {
    const token = await superToken();
    const [a, b] = [await makeShop(), await makeShop()];
    const { user } = await makeUser();
    const liveTokens = () => db.refreshToken.count({ where: { userId: user.id, revokedAt: null } });

    await createRefreshToken(user.id);
    const assigned = await call(assign, { token, body: { email: user.email.toUpperCase(), shopId: a.id } });
    expect(assigned.status).toBe(201);
    expect(assigned.body.admins.find((x: { id: string }) => x.id === user.id)).toMatchObject({ role: "ADMIN", shop: { id: a.id } });
    expect(await liveTokens()).toBe(0);

    await createRefreshToken(user.id);
    const moved = await call(moveAdmin, { method: "PATCH", token, params: { id: user.id }, body: { shopId: b.id } });
    expect(moved.body.admins.find((x: { id: string }) => x.id === user.id).shop.id).toBe(b.id);
    expect(await liveTokens()).toBe(0);

    await createRefreshToken(user.id);
    const revoked = await call(revoke, { method: "DELETE", token, params: { id: user.id } });
    expect(revoked.body.admins.some((x: { id: string }) => x.id === user.id)).toBe(false);
    expect(await db.user.findUniqueOrThrow({ where: { id: user.id } })).toMatchObject({ role: "USER", shopId: null });
    expect(await liveTokens()).toBe(0);
  });

  it("роль суперадмина снять нельзя", async () => {
    const { user } = await makeUser({ role: "SUPERADMIN" });
    const r = await call(revoke, { method: "DELETE", token: await superToken(), params: { id: user.id } });
    expect(r).toMatchObject({ status: 409, body: { error: { code: "SUPERADMIN_LOCKED" } } });
  });
});
