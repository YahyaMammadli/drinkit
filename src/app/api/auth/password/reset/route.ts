import { db } from "@/lib/db";
import { json, parseBody, route } from "@/lib/api/handler";
import { consumeCode } from "@/lib/auth/codes";
import { AppError } from "@/lib/auth/errors";
import { hashPassword } from "@/lib/auth/password";
import { revokeAllUserTokens } from "@/lib/auth/tokens";
import { resetPasswordSchema } from "@/lib/validation/auth";

export const POST = route(async (req) => {
  const { email, code, password } = await parseBody(req, resetPasswordSchema);

  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new AppError(400, "CODE_INVALID", "Код недействителен, запросите новый");

  await consumeCode(user.id, "PASSWORD_RESET", code);
  await db.user.update({
    where: { id: user.id },
    // Код пришёл на почту — значит, почта подтверждена
    data: { passwordHash: await hashPassword(password), emailVerified: user.emailVerified ?? new Date() },
  });
  // Новый пароль — все старые сессии отзываются
  await revokeAllUserTokens(user.id);

  return json({ ok: true });
});
