import "server-only";
import { db } from "@/lib/db";

export type SiteSettingsView = { winterMode: boolean };

/** Настройки сайта. Строки ещё нет — значит, всё по умолчанию. */
export async function getSiteSettings(): Promise<SiteSettingsView> {
  const row = await db.siteSettings.findUnique({ where: { id: 1 }, select: { winterMode: true } });
  return { winterMode: row?.winterMode ?? false };
}

export async function updateSiteSettings(input: Partial<SiteSettingsView>): Promise<SiteSettingsView> {
  const row = await db.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, ...input },
    update: input,
    select: { winterMode: true },
  });
  return row;
}

/** Категории, которые сейчас можно показывать и продавать. */
export function visibleCategoryWhere(winterMode: boolean) {
  return { isHidden: false, ...(winterMode ? {} : { winterOnly: false }) };
}
