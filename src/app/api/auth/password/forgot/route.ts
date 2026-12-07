import { requestLocale } from "@/i18n/request";
import { db } from "@/lib/db";
import { json, parseBody, route } from "@/lib/api/handler";
import { issueCodeQuietly } from "@/lib/auth/codes";
import { AUTH } from "@/lib/auth/config";
import { forgotPasswordSchema } from "@/lib/validation/auth";

export const POST = route(async (req) => {
  const { email } = await parseBody(req, forgotPasswordSchema);

  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const { retryAfterSec } = await issueCodeQuietly(user, "PASSWORD_RESET", requestLocale(req));
    return json({ ok: true, retryAfterSec });
  }
  return json({ ok: true, retryAfterSec: AUTH.codeResendCooldownSec });
});
