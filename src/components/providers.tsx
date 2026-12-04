"use client";

import { SessionProvider, signOut, useSession } from "next-auth/react";
import { useEffect } from "react";
import { setAccessToken } from "@/lib/http";

/** Держит access-токен axios в синхроне с сессией; при сбое ротации — выход. */
function SessionSync() {
  const { data } = useSession();
  useEffect(() => {
    setAccessToken(data?.accessToken ?? null);
    if (data?.error === "RefreshTokenError") void signOut({ callbackUrl: "/login" });
  }, [data]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // Опрос сессии раз в 10 минут: access живёт 15, jwt-callback обновит его заранее
    <SessionProvider refetchInterval={10 * 60} refetchOnWindowFocus>
      <SessionSync />
      {children}
    </SessionProvider>
  );
}
