"use client";

import { SnowflakeIcon } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/i18n/client";

/** compact — на телефоне только знак, без слова (в узкой шапке не хватает места). */
export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const { href } = useI18n();
  return (
    <Link href={href("/")} aria-label="drinkit" className={`flex items-center gap-3 text-xl font-extrabold ${light ? "text-white" : "text-ink"}`}>
      <span className={`grid size-9 place-items-center rounded-full ${light ? "bg-white text-primary" : "bg-primary text-white"}`}>
        <SnowflakeIcon className="hidden size-5 winter:block winter:animate-[spin_12s_linear_infinite] motion-reduce:animate-none" aria-hidden />
      </span>
      <span className={compact ? "max-sm:hidden" : undefined}>drinkit</span>
    </Link>
  );
}
