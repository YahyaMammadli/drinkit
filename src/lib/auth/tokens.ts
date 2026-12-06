import "server-only";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AUTH } from "./config";
import { generateToken, hashToken } from "./crypto";
import { AppError } from "./errors";

export type AccessPayload = {
  sub: string;
  role: Role;
  emailVerified: boolean;
  shopId: string | null;
};

const accessKey = () => {
  const s = process.env.JWT_ACCESS_SECRET;
  if (!s) throw new Error("JWT_ACCESS_SECRET не задан");
  return new TextEncoder().encode(s);
};

/** Access-токен: короткоживущий JWT (15 минут) для API. */
export async function signAccessToken(p: AccessPayload) {
  const expiresAt = Date.now() + AUTH.accessTokenTtlSec * 1000;
  const token = await new SignJWT({ role: p.role, ev: p.emailVerified, shop: p.shopId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt / 1000))
    .setAudience("drinkit-api")
    .sign(accessKey());
  return { token, expiresAt };
}

export async function verifyAccessToken(token: string): Promise<AccessPayload | null> {
  try {
    const { payload } = await jwtVerify(token, accessKey(), { audience: "drinkit-api" });
    return {
      sub: payload.sub!,
      role: payload.role as Role,
      emailVerified: Boolean(payload.ev),
      shopId: (payload.shop as string | null) ?? null,
    };
  } catch {
    return null;
  }
}

/** Refresh-токен: случайная строка, в базе — только хэш. */
export async function createRefreshToken(userId: string, remember = true) {
  const token = generateToken();
  const ttl = remember ? AUTH.refreshTokenTtlSec : AUTH.refreshTokenShortTtlSec;
  const record = await db.refreshToken.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ttl * 1000) },
  });
  return { token, id: record.id, expiresAt: record.expiresAt };
}

const userClaims = (u: { id: string; role: Role; emailVerified: Date | null; shopId: string | null }) => ({
  sub: u.id,
  role: u.role,
  emailVerified: Boolean(u.emailVerified),
  shopId: u.shopId,
});

/** Выдаёт пару токенов при входе. */
export async function issueTokenPair(
  user: { id: string; role: Role; emailVerified: Date | null; shopId: string | null },
  remember = true,
) {
  const access = await signAccessToken(userClaims(user));
  const refresh = await createRefreshToken(user.id, remember);
  return {
    accessToken: access.token,
    accessTokenExpires: access.expiresAt,
    refreshToken: refresh.token,
  };
}

/**
 * Ротация: старый refresh отзывается, выдаётся новый с тем же сроком жизни.
 * Повторное использование отозванного токена = вероятная кража → отзываем все токены пользователя.
 */
export async function rotateRefreshToken(token: string) {
  const record = await db.refreshToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!record) throw new AppError(401, "REFRESH_INVALID");

  if (record.revokedAt) {
    await revokeAllUserTokens(record.userId);
    throw new AppError(401, "REFRESH_REUSED");
  }
  if (record.expiresAt < new Date()) {
    throw new AppError(401, "REFRESH_EXPIRED");
  }
  if (record.user.blockedAt) {
    await revokeAllUserTokens(record.userId);
    throw new AppError(401, "ACCOUNT_BLOCKED");
  }

  const newToken = generateToken();
  const [, created] = await db.$transaction(async (tx) => {
    // Условие revokedAt: null защищает от гонки двух параллельных обновлений
    const revoked = await tx.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count === 0) throw new AppError(401, "REFRESH_REUSED");
    const created = await tx.refreshToken.create({
      data: { userId: record.userId, tokenHash: hashToken(newToken), expiresAt: record.expiresAt },
    });
    await tx.refreshToken.update({ where: { id: record.id }, data: { replacedBy: created.id } });
    return [revoked, created] as const;
  });

  const access = await signAccessToken(userClaims(record.user));
  return {
    user: record.user,
    accessToken: access.token,
    accessTokenExpires: access.expiresAt,
    refreshToken: newToken,
    refreshTokenExpires: created.expiresAt.getTime(),
  };
}

export async function revokeRefreshToken(token: string) {
  await db.refreshToken.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserTokens(userId: string) {
  await db.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
