import { describe, expect, it } from "vitest";
import { findOrCreateOAuthUser } from "@/lib/auth/oauth";
import { verifyPassword } from "@/lib/auth/password";
import { createRefreshToken } from "@/lib/auth/tokens";
import { db, makeUser, uid } from "./helpers";

describe("вход через Google", () => {
  it("создаёт нового пользователя с подтверждённой почтой и языком", async () => {
    const email = `g-${uid()}@drinkit.test`;
    const user = await findOrCreateOAuthUser({ email: email.toUpperCase(), emailVerified: true, name: "Aysel" }, "az");
    expect(user).toMatchObject({ email, name: "Aysel", locale: "az", role: "USER" });
    expect(user?.emailVerified).not.toBeNull();
  });

  it("не пускает, если Google не подтвердил почту", async () => {
    expect(await findOrCreateOAuthUser({ email: `g-${uid()}@drinkit.test`, emailVerified: false })).toBeNull();
    expect(await findOrCreateOAuthUser({ email: null, emailVerified: true })).toBeNull();
  });

  it("подтверждённый аккаунт с тем же email не меняется", async () => {
    const { user } = await makeUser();
    const found = await findOrCreateOAuthUser({ email: user.email, emailVerified: true, name: "Другое имя" });
    expect(found).toMatchObject({ id: user.id, name: user.name, passwordHash: user.passwordHash });
  });

  it("неподтверждённый аккаунт с тем же email: пароль чужого регистранта сбрасывается, сессии закрываются", async () => {
    const { user } = await makeUser({ verified: false });
    await createRefreshToken(user.id);
    const found = await findOrCreateOAuthUser({ email: user.email, emailVerified: true });
    expect(found?.id).toBe(user.id);
    expect(found?.emailVerified).not.toBeNull();
    expect(found?.passwordHash).not.toBe(user.passwordHash);
    expect(await verifyPassword("x", found!.passwordHash)).toBe(false);
    expect((await db.refreshToken.findFirstOrThrow({ where: { userId: user.id } })).revokedAt).not.toBeNull();
  });
});
