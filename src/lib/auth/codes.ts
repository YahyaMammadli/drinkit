import "server-only";
import type { CodePurpose } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/config";
import { db } from "@/lib/db";
import { sendCodeMail } from "@/lib/mail";
import { AUTH } from "./config";
import { generateCode, hashCode, safeEqualHex } from "./crypto";
import { AppError } from "./errors";

/**
 * Создаёт (или перевыпускает) код и отправляет письмо.
 * Повторная отправка — не чаще раза в 60 секунд.
 */
export async function issueCode(user: { id: string; email: string; name: string }, purpose: CodePurpose, locale: Locale) {
  const existing = await db.verificationCode.findUnique({
    where: { userId_purpose: { userId: user.id, purpose } },
  });
  if (existing) {
    const waitMs = existing.lastSentAt.getTime() + AUTH.codeResendCooldownSec * 1000 - Date.now();
    if (waitMs > 0) {
      throw new AppError(429, "CODE_COOLDOWN", {
        retryAfterSec: Math.ceil(waitMs / 1000),
      });
    }
  }

  const code = generateCode(AUTH.codeLength);
  const data = {
    codeHash: hashCode(code),
    attempts: 0,
    expiresAt: new Date(Date.now() + AUTH.codeTtlSec * 1000),
    lastSentAt: new Date(),
  };
  await db.verificationCode.upsert({
    where: { userId_purpose: { userId: user.id, purpose } },
    create: { userId: user.id, purpose, ...data },
    update: data,
  });

  await sendCodeMail({ to: user.email, name: user.name, code, purpose, locale });
  return { retryAfterSec: AUTH.codeResendCooldownSec };
}

/**
 * Для маршрутов, которые не должны выдавать, есть ли такой email: ожидание повторной отправки
 * отвечаем тем же «ok», что и для несуществующего адреса, только с оставшимся временем.
 */
export async function issueCodeQuietly(user: { id: string; email: string; name: string }, purpose: CodePurpose, locale: Locale) {
  try {
    return await issueCode(user, purpose, locale);
  } catch (e) {
    if (e instanceof AppError && e.code === "CODE_COOLDOWN") return { retryAfterSec: e.details!.retryAfterSec as number };
    throw e;
  }
}

/**
 * Проверяет код. 5 неверных попыток — код сгорает.
 * При успехе код удаляется (одноразовый).
 */
export async function consumeCode(userId: string, purpose: CodePurpose, code: string) {
  const record = await db.verificationCode.findUnique({
    where: { userId_purpose: { userId, purpose } },
  });
  if (!record || record.attempts >= AUTH.codeMaxAttempts) {
    throw new AppError(400, "CODE_INVALID");
  }
  if (record.expiresAt < new Date()) {
    throw new AppError(400, "CODE_EXPIRED");
  }

  // Попытку списываем до сравнения и атомарно: иначе параллельные запросы прочитали бы attempts = 0
  // и получили бы сколько угодно попыток угадать код
  const reserved = await db.verificationCode.updateMany({
    where: { id: record.id, attempts: { lt: AUTH.codeMaxAttempts } },
    data: { attempts: { increment: 1 } },
  });
  if (!reserved.count) throw new AppError(400, "CODE_INVALID");

  if (!safeEqualHex(record.codeHash, hashCode(code))) {
    const updated = await db.verificationCode.findUnique({ where: { id: record.id }, select: { attempts: true } });
    const attemptsLeft = Math.max(0, AUTH.codeMaxAttempts - (updated?.attempts ?? AUTH.codeMaxAttempts));
    throw new AppError(400, attemptsLeft ? "CODE_WRONG" : "CODE_EXHAUSTED", { attemptsLeft });
  }

  // deleteMany: из двух одновременных верных запросов код достанется только одному
  const { count } = await db.verificationCode.deleteMany({ where: { id: record.id } });
  if (!count) throw new AppError(400, "CODE_INVALID");
}
