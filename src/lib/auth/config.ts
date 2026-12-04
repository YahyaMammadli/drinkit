/** Сроки и лимиты авторизации (см. docs/mvp.md). */
export const AUTH = {
  accessTokenTtlSec: 15 * 60,
  refreshTokenTtlSec: 30 * 24 * 60 * 60,
  /** Без «Запомнить меня» refresh живёт сутки */
  refreshTokenShortTtlSec: 24 * 60 * 60,
  codeLength: 6,
  codeTtlSec: 10 * 60,
  codeMaxAttempts: 5,
  codeResendCooldownSec: 60,
} as const;

export const ROLES = ["USER", "ADMIN", "SUPERADMIN"] as const;
export type AppRole = (typeof ROLES)[number];
