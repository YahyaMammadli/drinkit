import "server-only";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation/auth";
import { AUTH } from "./config";
import { getDummyHash, verifyPassword } from "./password";
import { issueTokenPair, revokeRefreshToken, rotateRefreshToken } from "./tokens";

const REFRESH_LEEWAY_MS = 30_000;
const ROLE_CHECK_MS = 60_000;

const inflight = new Map<string, ReturnType<typeof rotateRefreshToken>>();

function rotateOnce(token: string) {
  let p = inflight.get(token);
  if (!p) {
    p = rotateRefreshToken(token).finally(() => setTimeout(() => inflight.delete(token), 5_000));
    inflight.set(token, p);
  }
  return p;
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: AUTH.refreshTokenTtlSec },
  pages: { signIn: "/login" }, // proxy добавит префикс языка
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: {
        email: { type: "email" },
        password: { type: "password" },
        remember: { type: "text" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse({
          email: raw?.email,
          password: raw?.password,
          remember: raw?.remember !== "false",
        });
        if (!parsed.success) return null;
        const { email, password, remember } = parsed.data;

        const user = await db.user.findUnique({ where: { email } });
        const ok = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
        if (!user || !ok) return null;
        if (user.blockedAt) throw new Error("ACCOUNT_BLOCKED");

        const pair = await issueTokenPair(user, remember);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: Boolean(user.emailVerified),
          shopId: user.shopId,
          ...pair,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        return {
          ...token,
          id: user.id,
          role: user.role,
          emailVerified: "isVerified" in user ? user.isVerified : false,
          shopId: user.shopId,
          accessToken: user.accessToken,
          accessTokenExpires: user.accessTokenExpires,
          refreshToken: user.refreshToken,
        };
      }
      if (token.error) return token;

      let changed = false;
      if (!token.checkedAt || Date.now() - token.checkedAt > ROLE_CHECK_MS) {
        const fresh = await db.user.findUnique({ where: { id: token.id }, select: { role: true, shopId: true, blockedAt: true } });
        if (!fresh || fresh.blockedAt) return { ...token, error: "RefreshTokenError" as const };
        changed = fresh.role !== token.role || fresh.shopId !== token.shopId;
        token = { ...token, checkedAt: Date.now() };
      }

      if (!changed && trigger !== "update" && Date.now() < token.accessTokenExpires - REFRESH_LEEWAY_MS) {
        return token;
      }

      try {
        const r = await rotateOnce(token.refreshToken);
        return {
          ...token,
          name: r.user.name,
          email: r.user.email,
          role: r.user.role,
          emailVerified: Boolean(r.user.emailVerified),
          shopId: r.user.shopId,
          accessToken: r.accessToken,
          accessTokenExpires: r.accessTokenExpires,
          refreshToken: r.refreshToken,
          checkedAt: Date.now(),
        };
      } catch {
        return { ...token, error: "RefreshTokenError" as const };
      }
    },
    async session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.id,
        name: token.name,
        email: token.email,
        role: token.role,
        emailVerified: token.emailVerified,
        shopId: token.shopId,
      };
      session.accessToken = token.accessToken;
      session.error = token.error;
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (token?.refreshToken) await revokeRefreshToken(token.refreshToken);
    },
  },
};
