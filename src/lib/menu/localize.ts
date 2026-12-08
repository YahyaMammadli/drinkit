import type { Locale } from "@/i18n/config";

export type Translated = { name: string; nameEn: string; nameAz: string };
export type TranslatedDescription = { description: string; descriptionEn: string; descriptionAz: string };

function pick(ru: string, en: string, az: string, locale: Locale) {
  return (locale === "en" ? en : locale === "az" ? az : "") || ru;
}

export const localName = (row: Translated, locale: Locale) => pick(row.name, row.nameEn, row.nameAz, locale);

export const localDescription = (row: TranslatedDescription, locale: Locale) =>
  pick(row.description, row.descriptionEn, row.descriptionAz, locale);

export const itemName = (item: { productName: string; nameEn: string; nameAz: string }, locale: Locale) =>
  pick(item.productName, item.nameEn, item.nameAz, locale);
