import "server-only";
import { db } from "@/lib/db";

/** winterMode — зимняя тема сайта для гостей, adminWinterMode — зимнее оформление админки. Включаются независимо. */
export type SiteSettingsView = { winterMode: boolean; adminWinterMode: boolean };

const select = { winterMode: true, adminWinterMode: true } as const;

/** Настройки сайта. Строки ещё нет — значит, всё по умолчанию. */
export async function getSiteSettings(): Promise<SiteSettingsView> {
  const row = await db.siteSettings.findUnique({ where: { id: 1 }, select });
  return { winterMode: row?.winterMode ?? false, adminWinterMode: row?.adminWinterMode ?? false };
}

export async function updateSiteSettings(input: Partial<SiteSettingsView>): Promise<SiteSettingsView> {
  return db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, ...input }, update: input, select });
}

/** Категории, которые сейчас можно показывать и продавать. */
export function visibleCategoryWhere(winterMode: boolean) {
  return { isHidden: false, ...(winterMode ? {} : { winterOnly: false }) };
}
