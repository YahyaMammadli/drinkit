import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("NEXTAUTH_SECRET не задан");
  return s;
}

/** Код из письма: 6 цифр — перебор тривиален, поэтому HMAC с серверным секретом, а не голый sha256. */
export const hashCode = (code: string) => createHmac("sha256", secret()).update(code).digest("hex");

export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const generateCode = (length = 6) =>
  Array.from({ length }, () => randomInt(0, 10)).join("");

/** Refresh-токен — 256 бит случайности, в базе только sha256. */
export const generateToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Код получения заказа: 3 символа без похожих букв/цифр. */
export function generatePickupCode() {
  const alphabet = "ABCEHKMPTX234679";
  return Array.from({ length: 3 }, () => alphabet[randomInt(0, alphabet.length)]).join("");
}
