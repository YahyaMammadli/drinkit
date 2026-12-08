import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale } from "./config";
import { dictionaries } from "./dictionaries";

export async function getI18n() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return { locale, d: dictionaries[locale], href: (path: string) => `/${locale}${path}` };
}
