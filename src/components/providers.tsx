"use client";

import { SessionProvider, signOut, useSession } from "next-auth/react";
import { Suspense, useEffect, useLayoutEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { SeasonSync, WinterEffects } from "@/components/winter/winter-effects";
import { I18nProvider, useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/ru";
import { setAccessToken } from "@/lib/http";
import { applyTheme } from "@/lib/theme";
import { usePrefs } from "@/stores/prefs";

/** Держит access-токен axios в синхроне с сессией; при сбое ротации — выход. */
function SessionSync() {
  const { data } = useSession();
  const { href } = useI18n();
  useEffect(() => {
    setAccessToken(data?.accessToken ?? null);
    if (data?.error === "RefreshTokenError") void signOut({ callbackUrl: href("/login") });
  }, [data, href]);
  return null;
}

/** Держит тему на <html>: в режиме «как в системе» следит за сменой темы ОС. */
function ThemeWatcher() {
  const theme = usePrefs((s) => s.theme);
  // При смене языка корневой layout рисуется заново и React сбрасывает атрибуты <html> — ставим тему обратно до отрисовки
  useLayoutEffect(() => applyTheme(theme), [theme]);
  useEffect(() => {
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);
  return null;
}

export function Providers({ locale, d, children }: { locale: Locale; d: Dictionary; children: React.ReactNode }) {
  return (
    <I18nProvider locale={locale} d={d}>
      {/* Опрос сессии раз в 10 минут: access живёт 15, jwt-callback обновит его заранее */}
      <SessionProvider refetchInterval={10 * 60} refetchOnWindowFocus>
        <SessionSync />
        <ThemeWatcher />
        <SeasonSync />
        {children}
        {/* usePathname — внутри Suspense, чтобы не мешать пререндеру */}
        <Suspense fallback={null}>
          <WinterEffects />
        </Suspense>
        <Toaster position="top-center" richColors />
      </SessionProvider>
    </I18nProvider>
  );
}
