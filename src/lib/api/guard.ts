import "server-only";
import { getServerSession } from "next-auth";
import type { AppRole } from "@/lib/auth/config";
import { AppError } from "@/lib/auth/errors";
import { db } from "@/lib/db";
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
  let auth = await getAuth(req);
  if (!auth) throw new AppError(401, "UNAUTHORIZED");
  if (opts.roles && !opts.roles.includes(auth.role)) {
    throw new AppError(403, "FORBIDDEN");
  }
  if (opts.roles) {
    // Роль в токене могла устареть (сняли с должности, перевели в другую кофейню, заблокировали) —
    // для служебных разделов верим только базе
    const fresh = await db.user.findUnique({ where: { id: auth.sub }, select: { role: true, shopId: true, blockedAt: true } });
    if (!fresh || fresh.blockedAt) throw new AppError(401, "UNAUTHORIZED");
    if (!opts.roles.includes(fresh.role)) throw new AppError(403, "FORBIDDEN");
    auth = { ...auth, role: fresh.role, shopId: fresh.shopId };
  }
  if (opts.verified && !auth.emailVerified) {
    throw new AppError(403, "EMAIL_NOT_VERIFIED");
  }
  return auth;
}

export const STAFF_ROLES: AppRole[] = ["ADMIN", "SUPERADMIN"];
