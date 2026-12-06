"use client";

import { CoffeeIcon, FlaskConicalIcon, SnowflakeIcon, SunIcon, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { MenuKind } from "@/lib/menu/kinds";
import { cn } from "@/lib/utils";

export const MENU_ICONS: Record<MenuKind, LucideIcon> = {
  PERMANENT: CoffeeIcon,
  WINTER: SnowflakeIcon,
  SUMMER: SunIcon,
  EXPERIMENTAL: FlaskConicalIcon,
};

const TONES: Record<MenuKind, string> = {
  PERMANENT: "bg-muted text-muted-foreground",
  WINTER: "bg-ice text-primary dark:bg-[#1b2850] dark:text-[#9fb6ff]",
  SUMMER: "bg-[#fff1cc] text-[#8a5a00] dark:bg-[#3a2d10] dark:text-[#ffd479]",
  EXPERIMENTAL: "bg-[#efe5ff] text-[#6b3fc4] dark:bg-[#2a1f45] dark:text-[#c7a8ff]",
};

/** Короткая метка меню: «Зима», «Лето», «Эксперимент». */
export function MenuKindTag({ kind, full = false, className }: { kind: MenuKind; full?: boolean; className?: string }) {
  const { d } = useI18n();
  const Icon = MENU_ICONS[kind];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap", TONES[kind], className)}>
      <Icon className="size-3" aria-hidden />
      {full ? d.menu.kinds[kind] : d.menu.kindTags[kind]}
    </span>
  );
}
