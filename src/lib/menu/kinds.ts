/** Меню позиций: общий модуль для сервера и клиента (без обращения к базе). */
import type { AppRole } from "@/lib/auth/config";

/** Порядок — как в админке и в выпадающем списке. */
export const MENU_KINDS = ["PERMANENT", "WINTER", "SUMMER", "EXPERIMENTAL"] as const;
export type MenuKind = (typeof MENU_KINDS)[number];
export type MenuSwitches = Record<MenuKind, boolean>;

/** Пока переключатель не трогали: постоянное меню включено, остальные — нет. */
export const MENU_DEFAULTS: MenuSwitches = { PERMANENT: true, WINTER: false, SUMMER: false, EXPERIMENTAL: false };

/** Постоянное меню отключает только SUPERADMIN, остальные меню — любой сотрудник админки. */
export function canToggleMenu(role: AppRole | undefined, kind: MenuKind) {
  if (role !== "ADMIN" && role !== "SUPERADMIN") return false;
  return kind !== "PERMANENT" || role === "SUPERADMIN";
}

export const enabledMenus = (switches: MenuSwitches) => MENU_KINDS.filter((k) => switches[k]);
