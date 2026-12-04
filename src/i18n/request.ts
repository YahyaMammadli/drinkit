import { DEFAULT_LOCALE, LOCALE_COOKIE, hasLocale, matchLocale, type Locale } from "./config";

/** Локаль запроса к API: заголовок x-locale (axios) → cookie → Accept-Language. */
export function requestLocale(req?: Request): Locale {
  if (!req) return DEFAULT_LOCALE;
  const header = req.headers.get("x-locale");
  if (hasLocale(header)) return header;
  const cookie = req.headers.get("cookie")?.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([a-z]+)`))?.[1];
  if (hasLocale(cookie)) return cookie;
  return matchLocale(req.headers.get("accept-language"));
}
