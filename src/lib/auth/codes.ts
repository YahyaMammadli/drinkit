import "server-only";
import type { CodePurpose } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { sendCodeMail } from "@/lib/mail";
import { AUTH } from "./config";
import { generateCode, hashCode, safeEqualHex } from "./crypto";
import { AppError } from "./errors";

/**
 * Создаёт (или перевыпускает) код и отправляет письмо.
 * Повторная отправка — не чаще раза в 60 секунд.
 */
export async function issueCode(user: { id: string; email: string; name: string }, purpose: CodePurpose) {
  const existing = await db.verificationCode.findUnique({
    where: { userId_purpose: { userId: user.id, purpose } },
  });
  if (existing) {
    const waitMs = existing.lastSentAt.getTime() + AUTH.codeResendCooldownSec * 1000 - Date.now();
    if (waitMs > 0) {
      throw new AppError(429, "CODE_COOLDOWN", "Код можно запросить повторно чуть позже", {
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

  await sendCodeMail({ to: user.email, name: user.name, code, purpose });
  return { retryAfterSec: AUTH.codeResendCooldownSec };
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
    throw new AppError(400, "CODE_INVALID", "Код недействителен, запросите новый");
  }
  if (record.expiresAt < new Date()) {
    throw new AppError(400, "CODE_EXPIRED", "Срок действия кода истёк, запросите новый");
  }

  if (!safeEqualHex(record.codeHash, hashCode(code))) {
    const updated = await db.verificationCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    const attemptsLeft = Math.max(0, AUTH.codeMaxAttempts - updated.attempts);
    throw new AppError(
      400,
      attemptsLeft ? "CODE_WRONG" : "CODE_INVALID",
      attemptsLeft ? `Неверный код. Осталось попыток: ${attemptsLeft}` : "Попытки закончились, запросите новый код",
      { attemptsLeft },
    );
  }

  await db.verificationCode.delete({ where: { id: record.id } });
}
