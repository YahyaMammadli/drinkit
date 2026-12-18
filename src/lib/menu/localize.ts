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

const unit = (ru: string) => new RegExp(`(?<!\\p{L})${ru}(?!\\p{L})`, "gu");

const UNITS: Record<Exclude<Locale, "ru">, [RegExp, string][]> = {
  en: [[unit("мл"), "ml"], [unit("шт"), "pc"], [unit("л"), "l"], [unit("г"), "g"]],
  az: [[unit("мл"), "ml"], [unit("шт"), "əd."], [unit("л"), "l"], [unit("г"), "q"]],
};

export const localSize = (label: string, locale: Locale) =>
  locale === "ru" ? label : UNITS[locale].reduce((s, [from, to]) => s.replace(from, to), label);

export type TranslatedShop = Translated & {
  address: string;
  addressEn: string;
  addressAz: string;
  openingHours: string;
  openingHoursEn: string;
  openingHoursAz: string;
};

export const localShop = <T extends TranslatedShop>(
  { nameEn, nameAz, addressEn, addressAz, openingHoursEn, openingHoursAz, ...shop }: T,
  locale: Locale,
) => ({
  ...shop,
  name: pick(shop.name, nameEn, nameAz, locale),
  address: pick(shop.address, addressEn, addressAz, locale),
  openingHours: pick(shop.openingHours, openingHoursEn, openingHoursAz, locale),
});
