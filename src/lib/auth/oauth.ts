import "server-only";
import { randomBytes } from "node:crypto";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { db } from "@/lib/db";
import { hashPassword } from "./password";
import { revokeAllUserTokens } from "./tokens";

export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export type OAuthIdentity = { email?: string | null; emailVerified?: boolean; name?: string | null };

const unusablePassword = () => hashPassword(randomBytes(32).toString("hex"));

export async function findOrCreateOAuthUser(identity: OAuthIdentity, locale: Locale = DEFAULT_LOCALE) {
  const email = identity.email?.trim().toLowerCase();
  if (!email || !identity.emailVerified) return null;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.emailVerified) return existing;
    await revokeAllUserTokens(existing.id);
    return db.user.update({
      where: { id: existing.id },
      data: { emailVerified: new Date(), passwordHash: await unusablePassword() },
    });
  }

  const name = identity.name?.trim().slice(0, 60) || email.split("@")[0];
  return db.user.create({
    data: { email, name, locale, emailVerified: new Date(), passwordHash: await unusablePassword() },
  });
}
