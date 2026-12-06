import "server-only";
import { db } from "@/lib/db";
import { enabledMenus, MENU_DEFAULTS, type MenuKind, type MenuSwitches } from "./kinds";

export async function getMenuSwitches(): Promise<MenuSwitches> {
  const rows = await db.menuSwitch.findMany();
  return { ...MENU_DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.kind, r.enabled])) };
}

export async function setMenuSwitch(kind: MenuKind, enabled: boolean): Promise<MenuSwitches> {
  await db.menuSwitch.upsert({ where: { kind }, create: { kind, enabled }, update: { enabled } });
  return getMenuSwitches();
}

/** Позиции, которые сейчас можно показывать и продавать: включённое меню и видимая категория. */
export async function visibleProductWhere() {
  return { menu: { in: enabledMenus(await getMenuSwitches()) }, category: { isHidden: false } };
}
