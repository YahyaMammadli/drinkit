import { requestLocale } from "@/i18n/request";
import { db } from "@/lib/db";
import { json, parseBody, route } from "@/lib/api/handler";
import { issueCode } from "@/lib/auth/codes";
import { AppError } from "@/lib/auth/errors";
import { hashPassword } from "@/lib/auth/password";
import { registerSchema } from "@/lib/validation/auth";

export const POST = route(async (req) => {
  const { name, email, phone, password } = await parseBody(req, registerSchema);
  const locale = requestLocale(req);

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, "EMAIL_TAKEN", { fields: { email: "EMAIL_TAKEN" } });
  }

  const user = await db.user
    .create({ data: { name, email, phone, passwordHash: await hashPassword(password), locale } })
    .catch((e: unknown) => {
      if ((e as { code?: string }).code === "P2002") throw new AppError(409, "EMAIL_TAKEN", { fields: { email: "EMAIL_TAKEN" } });
      throw e;
    });
  const { retryAfterSec } = await issueCode(user, "EMAIL_VERIFY", locale).catch(async (e: unknown) => {
    await db.user.delete({ where: { id: user.id } });
    throw e;
  });

  return json({ ok: true, email: user.email, retryAfterSec }, 201);
});
