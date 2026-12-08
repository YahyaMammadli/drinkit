import type { AppRole } from "@/lib/auth/config";

export const MENU_KINDS = ["PERMANENT", "WINTER", "SUMMER", "EXPERIMENTAL"] as const;
export type MenuKind = (typeof MENU_KINDS)[number];
export type MenuSwitches = Record<MenuKind, boolean>;

export const MENU_DEFAULTS: MenuSwitches = { PERMANENT: true, WINTER: false, SUMMER: false, EXPERIMENTAL: false };

export function canToggleMenu(role: AppRole | undefined, kind: MenuKind) {
  if (role !== "ADMIN" && role !== "SUPERADMIN") return false;
  return kind !== "PERMANENT" || role === "SUPERADMIN";
}

export const enabledMenus = (switches: MenuSwitches) => MENU_KINDS.filter((k) => switches[k]);
