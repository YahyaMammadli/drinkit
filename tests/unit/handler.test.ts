import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseBody, route } from "@/lib/api/handler";
import { AppError } from "@/lib/auth/errors";

const call = async (fn: (req: Request) => Promise<Response>, locale: string, body?: string) => {
  const res = await route(fn)(new Request("http://x/api", { method: "POST", headers: { "x-locale": locale }, body }), {});
  return { status: res.status, body: await res.json() };
};

describe("route(): ошибки на языке запроса", () => {
  it("AppError с параметрами", async () => {
    const fn = async () => { throw new AppError(400, "CODE_WRONG", { attemptsLeft: 2 }); };
    expect(await call(fn, "ru")).toEqual({ status: 400, body: { error: { code: "CODE_WRONG", message: "Неверный код. Осталось попыток: 2", attemptsLeft: 2 } } });
    expect((await call(fn, "en")).body.error.message).toContain("2");
  });

  it("ошибки полей AppError переводятся", async () => {
    const fn = async () => { throw new AppError(409, "EMAIL_TAKEN", { fields: { email: "EMAIL_TAKEN" } }); };
    const { body } = await call(fn, "az");
    expect(body.error.fields.email).toBe(body.error.message);
    expect(body.error.message).not.toBe("EMAIL_TAKEN");
  });

  it("ZodError → 422 с переведёнными полями; встроенный текст zod заменяется", async () => {
    const schema = z.object({ email: z.string().email("emailInvalid"), age: z.number() });
    const fn = async (req: Request) => { await parseBody(req, schema); return new Response(); };
    const { status, body } = await call(fn, "en", JSON.stringify({ email: "x" }));
    expect(status).toBe(422);
    expect(body.error).toEqual({ code: "VALIDATION", message: "Please check the form", fields: { email: "Enter a valid email", age: "Invalid value" } });
  });

  it("битый JSON → BAD_JSON", async () => {
    const fn = async (req: Request) => { await parseBody(req, z.object({})); return new Response(); };
    expect(await call(fn, "ru", "{oops")).toMatchObject({ status: 400, body: { error: { code: "BAD_JSON" } } });
  });

  it("неожиданная ошибка → 500 без подробностей", async () => {
    const fn = async () => { throw new Error("секретная деталь"); };
    const orig = console.error;
    console.error = () => {};
    const r = await call(fn, "ru");
    console.error = orig;
    expect(r).toEqual({ status: 500, body: { error: { code: "INTERNAL", message: "Что-то пошло не так" } } });
  });
});
