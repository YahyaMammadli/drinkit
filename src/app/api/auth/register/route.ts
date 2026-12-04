import { db } from "@/lib/db";
import { json, parseBody, route } from "@/lib/api/handler";
import { issueCode } from "@/lib/auth/codes";
import { AppError } from "@/lib/auth/errors";
import { hashPassword } from "@/lib/auth/password";
import { registerSchema } from "@/lib/validation/auth";

export const POST = route(async (req) => {
  const { name, email, phone, password } = await parseBody(req, registerSchema);

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, "EMAIL_TAKEN", "Этот email уже зарегистрирован", {
      fields: { email: "Этот email уже зарегистрирован" },
    });
  }

  const user = await db.user.create({
    data: { name, email, phone, passwordHash: await hashPassword(password) },
  });
  const { retryAfterSec } = await issueCode(user, "EMAIL_VERIFY");

  return json({ ok: true, email: user.email, retryAfterSec }, 201);
});
