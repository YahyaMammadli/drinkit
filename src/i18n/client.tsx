"use client";

import { createContext, useContext, useMemo } from "react";
import { setHttpLocale } from "@/lib/http";
import { INTL_LOCALE, format, plural, type Locale, type PluralForms } from "./config";
import type { Dictionary } from "./dictionaries/ru";

type I18n = {
  locale: Locale;
  d: Dictionary;
  /** Подстановка параметров в строку словаря */
  t: typeof format;
  /** Путь с префиксом локали: href("/cart") → "/en/cart" */
  href: (path: string) => string;
  plural: (n: number, forms: PluralForms) => string;
  /** Перевод ключа валидации (сообщения zod — это ключи словаря validation) */
  v: (key: string | undefined) => string | undefined;
  intl: string;
};

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ locale, d, children }: { locale: Locale; d: Dictionary; children: React.ReactNode }) {
  // axios отправляет локаль в заголовке, чтобы API отвечало на нужном языке
  setHttpLocale(locale);
  const value = useMemo<I18n>(
    () => ({
      locale,
      d,
      t: format,
      href: (path) => `/${locale}${path === "/" ? "" : path}`,
      plural: (n, forms) => plural(locale, n, forms),
      v: (key) => (key ? ((d.validation as Record<string, string>)[key] ?? key) : undefined),
      intl: INTL_LOCALE[locale],
    }),
    [locale, d],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n вне I18nProvider");
  return ctx;
}
