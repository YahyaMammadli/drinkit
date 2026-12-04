export const LOCALES = ["ru", "en", "az"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ru";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const hasLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/** Локаль для Intl (числа, даты, валюты). */
export const INTL_LOCALE: Record<Locale, string> = { ru: "ru-RU", en: "en-GB", az: "az-Latn-AZ" };
export const LOCALE_LABEL: Record<Locale, string> = { ru: "Русский", en: "English", az: "Azərbaycanca" };

/** Выбор локали по Accept-Language: первая поддерживаемая, иначе русский. */
export function matchLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const langs = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { base: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  return langs.find((l) => hasLocale(l.base))?.base as Locale | undefined ?? DEFAULT_LOCALE;
}

/** Подстановка параметров: format("Осталось {n}", { n: 3 }). */
export function format(template: string, params?: Record<string, string | number>) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

/** Множественное число через Intl.PluralRules: forms = { one, few?, many?, other }. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export function plural(locale: Locale, n: number, forms: PluralForms) {
  const rule = new Intl.PluralRules(INTL_LOCALE[locale]).select(n);
  return forms[rule] ?? forms.other;
}

/** Запоминает язык в cookie (на клиенте), чтобы proxy выбирал его для путей без префикса. */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
