import { db } from "@/lib/db";
import { json, parseBody, route } from "@/lib/api/handler";
import { consumeCode } from "@/lib/auth/codes";
import { AppError } from "@/lib/auth/errors";
import { verifyEmailSchema } from "@/lib/validation/auth";

export const POST = route(async (req) => {
  const { email, code } = await parseBody(req, verifyEmailSchema);

  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new AppError(400, "CODE_INVALID", "Код недействителен, запросите новый");
  if (user.emailVerified) return json({ ok: true, alreadyVerified: true });

  await consumeCode(user.id, "EMAIL_VERIFY", code);
  await db.user.update({ where: { id: user.id }, data: { emailVerified: new Date() } });

  return json({ ok: true });
});
