import "server-only";
import { getServerSession } from "next-auth";
import type { AppRole } from "@/lib/auth/config";
import { AppError } from "@/lib/auth/errors";
import { authOptions } from "@/lib/auth/options";
import { verifyAccessToken, type AccessPayload } from "@/lib/auth/tokens";

/**
 * Текущий пользователь API-запроса.
 * Источник — заголовок Authorization: Bearer <access> (axios),
 * запасной вариант — cookie-сессия NextAuth (серверные компоненты, fetch без заголовка).
 */
export async function getAuth(req?: Request): Promise<AccessPayload | null> {
  const header = req?.headers.get("authorization");
  if (header?.startsWith("Bearer ")) {
    return verifyAccessToken(header.slice(7));
  }
  const session = await getServerSession(authOptions);
  if (!session?.user || session.error) return null;
  return {
    sub: session.user.id,
    role: session.user.role,
    emailVerified: session.user.emailVerified,
    shopId: session.user.shopId,
  };
}

type RequireOpts = { roles?: AppRole[]; verified?: boolean };

export async function requireAuth(req: Request, opts: RequireOpts = {}) {
  const auth = await getAuth(req);
  if (!auth) throw new AppError(401, "UNAUTHORIZED", "Требуется вход");
  if (opts.roles && !opts.roles.includes(auth.role)) {
    throw new AppError(403, "FORBIDDEN", "Недостаточно прав");
  }
  if (opts.verified && !auth.emailVerified) {
    throw new AppError(403, "EMAIL_NOT_VERIFIED", "Подтвердите почту, чтобы продолжить");
  }
  return auth;
}

export const STAFF_ROLES: AppRole[] = ["ADMIN", "SUPERADMIN"];
