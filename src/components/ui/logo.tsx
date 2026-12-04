"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";

export function Logo({ light = false }: { light?: boolean }) {
  const { href } = useI18n();
  return (
    <Link href={href("/")} className={`flex items-center gap-3 text-xl font-extrabold ${light ? "text-white" : "text-ink"}`}>
      <span className={`block size-9 rounded-full ${light ? "bg-white" : "bg-primary"}`} />
      drinkit
    </Link>
  );
}
