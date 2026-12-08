import "server-only";
import { db } from "@/lib/db";

export type SiteSettingsView = { winterMode: boolean; adminWinterMode: boolean };

const select = { winterMode: true, adminWinterMode: true } as const;

export async function getSiteSettings(): Promise<SiteSettingsView> {
  const row = await db.siteSettings.findUnique({ where: { id: 1 }, select });
  return { winterMode: row?.winterMode ?? false, adminWinterMode: row?.adminWinterMode ?? false };
}

export async function updateSiteSettings(input: Partial<SiteSettingsView>): Promise<SiteSettingsView> {
  return db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, ...input }, update: input, select });
}
