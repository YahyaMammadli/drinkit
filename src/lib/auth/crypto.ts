import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("NEXTAUTH_SECRET не задан");
  return s;
}

export const hashCode = (code: string) => createHmac("sha256", secret()).update(code).digest("hex");

export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const generateCode = (length = 6) =>
  Array.from({ length }, () => randomInt(0, 10)).join("");

export const generateToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function generatePickupCode() {
  const alphabet = "ABCEHKMPTX234679";
  return Array.from({ length: 3 }, () => alphabet[randomInt(0, alphabet.length)]).join("");
}
