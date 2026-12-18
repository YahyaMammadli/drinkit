import "server-only";
import type { CodePurpose } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/config";
import { db } from "@/lib/db";
import { sendCodeMail } from "@/lib/mail";
import { AUTH } from "./config";
import { generateCode, hashCode, safeEqualHex } from "./crypto";
import { AppError } from "./errors";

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

  try {
    await sendCodeMail({ to: user.email, name: user.name, code, purpose, locale });
  } catch (e) {
    console.error("[mail] письмо с кодом не отправлено", e);
    await db.verificationCode.deleteMany({ where: { userId: user.id, purpose } });
    throw new AppError(503, "MAIL_UNAVAILABLE");
  }
  return { retryAfterSec: AUTH.codeResendCooldownSec };
}

export async function issueCodeQuietly(user: { id: string; email: string; name: string }, purpose: CodePurpose, locale: Locale) {
  try {
    return await issueCode(user, purpose, locale);
  } catch (e) {
    if (e instanceof AppError && e.code === "CODE_COOLDOWN") return { retryAfterSec: e.details!.retryAfterSec as number };
    throw e;
  }
}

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

  const { count } = await db.verificationCode.deleteMany({ where: { id: record.id } });
  if (!count) throw new AppError(400, "CODE_INVALID");
}
