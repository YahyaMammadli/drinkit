import { afterAll, describe, expect, it } from "vitest";
import { GET as adminSite, PUT as setSite } from "@/app/api/admin/site/route";
import { GET as publicSite } from "@/app/api/site/route";
import { call, db, makeUser } from "./helpers";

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
    await call(setSite, { method: "PUT", body: { adminWinterMode: false }, token: su.token });
  });
});
