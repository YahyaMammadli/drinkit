import { requestLocale } from "@/i18n/request";
import { db } from "@/lib/db";
import { json, parseBody, route } from "@/lib/api/handler";
import { issueCodeQuietly } from "@/lib/auth/codes";
import { AUTH } from "@/lib/auth/config";
import { resendCodeSchema } from "@/lib/validation/auth";

/** Ответ одинаковый для существующих и несуществующих email — без перебора аккаунтов. */
export const POST = route(async (req) => {
  const { email, purpose } = await parseBody(req, resendCodeSchema);

  const user = await db.user.findUnique({ where: { email } });
  const needsCode = user && (purpose === "PASSWORD_RESET" || !user.emailVerified);
  if (needsCode) {
    const { retryAfterSec } = await issueCodeQuietly(user, purpose, requestLocale(req));
    return json({ ok: true, retryAfterSec });
  }
  return json({ ok: true, retryAfterSec: AUTH.codeResendCooldownSec });
});
