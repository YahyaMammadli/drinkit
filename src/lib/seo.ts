import type { Metadata } from "next";
import { DEFAULT_LOCALE, INTL_LOCALE, LOCALES, type Locale } from "@/i18n/config";

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? (productionHost ? `https://${productionHost}` : "http://localhost:3000"),
);

export const SITE_NAME = "drinkit";
export const BRAND_COLOR = "#334cdb";

export const PUBLIC_PATHS = ["/", "/menu"] as const;

export function siteVerification(): Metadata["verification"] {
  const bing = process.env.BING_SITE_VERIFICATION;
  return {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    yandex: process.env.YANDEX_VERIFICATION || undefined,
    other: bing ? { "msvalidate.01": bing } : undefined,
  };
}

export const NO_INDEX: Metadata["robots"] = { index: false, follow: false };

export const localizedPath = (locale: Locale, path: string) => `/${locale}${path === "/" ? "" : path}`;

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();

export const ogLocale = (locale: Locale) => {
  const parts = INTL_LOCALE[locale].split("-");
  return `${parts[0]}_${parts[parts.length - 1]}`;
};

export function languageAlternates(path: string, toUrl: (p: string) => string = (p) => p) {
  return {
    ...Object.fromEntries(LOCALES.map((l) => [l, toUrl(localizedPath(l, path))])),
    "x-default": toUrl(localizedPath(DEFAULT_LOCALE, path)),
  };
}

export function publicPageMeta(locale: Locale, path: string): Metadata {
  return { alternates: { canonical: localizedPath(locale, path), languages: languageAlternates(path) } };
}
