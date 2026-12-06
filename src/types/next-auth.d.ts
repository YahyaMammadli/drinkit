import type { DefaultSession } from "next-auth";
import type { AppRole } from "@/lib/auth/config";

declare module "next-auth" {
  interface User {
    id: string;
    role: AppRole;
    isVerified: boolean;
    shopId: string | null;
    accessToken: string;
    accessTokenExpires: number;
    refreshToken: string;
  }

  interface Session {
    user: {
      id: string;
      role: AppRole;
      emailVerified: boolean;
      shopId: string | null;
    } & DefaultSession["user"];
    accessToken: string;
    error?: "RefreshTokenError";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: AppRole;
    emailVerified: boolean;
    shopId: string | null;
    accessToken: string;
    accessTokenExpires: number;
    refreshToken: string;
    /** Когда роль и блокировка последний раз сверялись с базой (мс) */
    checkedAt?: number;
    error?: "RefreshTokenError";
  }
}
