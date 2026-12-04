import { json, parseBody, route } from "@/lib/api/handler";
import { rotateRefreshToken } from "@/lib/auth/tokens";
import { refreshSchema } from "@/lib/validation/auth";

/**
 * Ротация для внешних клиентов (мобильное приложение, Postman).
 * Сайт обновляет токены внутри NextAuth (jwt-callback) тем же rotateRefreshToken.
 */
export const POST = route(async (req) => {
  const { refreshToken } = await parseBody(req, refreshSchema);
  const r = await rotateRefreshToken(refreshToken);
  return json({
    accessToken: r.accessToken,
    accessTokenExpires: r.accessTokenExpires,
    refreshToken: r.refreshToken,
    refreshTokenExpires: r.refreshTokenExpires,
  });
});
