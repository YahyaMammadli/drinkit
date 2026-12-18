import { describe, expect, it, vi } from "vitest";
import { POST as forgot } from "@/app/api/auth/password/forgot/route";
import { POST as reset } from "@/app/api/auth/password/reset/route";
import { POST as refresh } from "@/app/api/auth/refresh/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as verifyEmail } from "@/app/api/auth/verify-email/route";
import { verifyPassword } from "@/lib/auth/password";
import { createRefreshToken } from "@/lib/auth/tokens";
import { call, db, makeUser, uid } from "./helpers";
import { lastCode, mailbox } from "./mailbox";

const signup = (email: string, locale = "ru") =>
  call(register, {
    locale,
    body: { name: "Анна", email, password: "Secret123", passwordConfirm: "Secret123", acceptTerms: true },
  });

describe("регистрация и подтверждение почты", () => {
  it("письмо с кодом на языке регистрации; верный код подтверждает почту", async () => {
    const email = `new-${uid()}@drinkit.test`;
    const r = await signup(email, "az");
    expect(r).toMatchObject({ status: 201, body: { ok: true, email } });
    expect(mailbox.at(-1)).toMatchObject({ to: email, purpose: "EMAIL_VERIFY", locale: "az" });
    expect((await db.user.findUniqueOrThrow({ where: { email } })).locale).toBe("az");

    const ok = await call(verifyEmail, { body: { email, code: lastCode(email) } });
    expect(ok).toMatchObject({ status: 200, body: { ok: true } });
    expect((await db.user.findUniqueOrThrow({ where: { email } })).emailVerified).not.toBeNull();
  });

  it("неверный код уменьшает число попыток, после пятой код сгорает", async () => {
    const email = `wrong-${uid()}@drinkit.test`;
    await signup(email);
    const good = lastCode(email)!;
    const bad = good === "000000" ? "111111" : "000000";
    const first = await call(verifyEmail, { locale: "en", body: { email, code: bad } });
    expect(first).toMatchObject({ status: 400, body: { error: { code: "CODE_WRONG", attemptsLeft: 4 } } });
    expect(first.body.error.message).toContain("4");
    for (let i = 0; i < 3; i++) await call(verifyEmail, { body: { email, code: bad } });
    expect((await call(verifyEmail, { body: { email, code: bad } })).body.error.code).toBe("CODE_EXHAUSTED");
    expect((await call(verifyEmail, { body: { email, code: good } })).body.error.code).toBe("CODE_INVALID");
  });

  it("параллельные неверные коды не дают больше пяти попыток", async () => {
    const email = `burst-${uid()}@drinkit.test`;
    await signup(email);
    const good = lastCode(email)!;
    const bad = good === "000000" ? "111111" : "000000";
    await Promise.all(Array.from({ length: 12 }, () => call(verifyEmail, { body: { email, code: bad } })));
    const { attempts } = await db.verificationCode.findFirstOrThrow({ where: { user: { email } } });
    expect(attempts).toBe(5);
    expect((await call(verifyEmail, { body: { email, code: good } })).body.error.code).toBe("CODE_INVALID");
  });

  it("повторный запрос сброса пароля отвечает как для чужого email — без 429", async () => {
    const { user } = await makeUser();
    expect(await call(forgot, { body: { email: user.email } })).toMatchObject({ status: 200, body: { ok: true } });
    const again = await call(forgot, { body: { email: user.email } });
    expect(again.status).toBe(200);
    expect(again.body.retryAfterSec).toBeGreaterThan(0);
  });

  it("сброс пароля: код из письма меняет пароль, подтверждает почту и закрывает старые сессии", async () => {
    const { user } = await makeUser({ verified: false });
    const { token } = await createRefreshToken(user.id);
    await call(forgot, { locale: "en", body: { email: user.email } });
    expect(mailbox.at(-1)).toMatchObject({ to: user.email, purpose: "PASSWORD_RESET", locale: "en" });

    const wrong = await call(reset, { body: { email: user.email, code: "000000", password: "NewSecret456", passwordConfirm: "NewSecret456" } });
    if (lastCode(user.email) !== "000000") expect(wrong.body.error.code).toBe("CODE_WRONG");

    const ok = await call(reset, {
      body: { email: user.email, code: lastCode(user.email), password: "NewSecret456", passwordConfirm: "NewSecret456" },
    });
    expect(ok).toMatchObject({ status: 200, body: { ok: true } });
    const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await verifyPassword("NewSecret456", fresh.passwordHash)).toBe(true);
    expect(fresh.emailVerified).not.toBeNull();
    expect((await call(refresh, { body: { refreshToken: token } })).status).toBe(401);

    const again = await call(reset, {
      body: { email: user.email, code: lastCode(user.email), password: "Another789", passwordConfirm: "Another789" },
    });
    expect(again.body.error.code).toBe("CODE_INVALID");
  });

  it("письмо не ушло: регистрация откатывается, повтор с тем же email проходит", async () => {
    const mail = await import("@/lib/mail");
    const spy = vi.spyOn(mail, "sendCodeMail").mockRejectedValueOnce(new Error("SMTP down"));
    const email = `smtp-${uid()}@drinkit.test`;
    const failed = await signup(email);
    expect(failed).toMatchObject({ status: 503, body: { error: { code: "MAIL_UNAVAILABLE" } } });
    expect(await db.user.findUnique({ where: { email } })).toBeNull();
    spy.mockRestore();
    expect((await signup(email)).status).toBe(201);
  });

  it("сброс для незнакомого email не раскрывает, что аккаунта нет", async () => {
    const r = await call(forgot, { body: { email: `ghost-${uid()}@drinkit.test` } });
    expect(r).toMatchObject({ status: 200, body: { ok: true } });
  });

  it("занятый email — 409 с ошибкой поля", async () => {
    const { user } = await makeUser();
    const r = await signup(user.email);
    expect(r).toMatchObject({ status: 409, body: { error: { code: "EMAIL_TAKEN", fields: { email: "Этот email уже зарегистрирован" } } } });
  });
});

describe("refresh-токены", () => {
  it("ротация выдаёт новый токен; повтор старого отзывает все сессии", async () => {
    const { user } = await makeUser();
    const { token: first } = await createRefreshToken(user.id);
    const other = await createRefreshToken(user.id);

    const r = await call(refresh, { body: { refreshToken: first } });
    expect(r.status).toBe(200);
    expect(r.body.refreshToken).not.toBe(first);
    expect(r.body.accessToken).toEqual(expect.any(String));

    const reuse = await call(refresh, { body: { refreshToken: first } });
    expect(reuse).toMatchObject({ status: 401, body: { error: { code: "REFRESH_REUSED" } } });
    expect((await call(refresh, { body: { refreshToken: r.body.refreshToken } })).status).toBe(401);
    expect((await call(refresh, { body: { refreshToken: other.token } })).status).toBe(401);
  });

  it("неизвестный токен — REFRESH_INVALID", async () => {
    const r = await call(refresh, { body: { refreshToken: "x".repeat(43) } });
    expect(r.body.error.code).toBe("REFRESH_INVALID");
  });
});
