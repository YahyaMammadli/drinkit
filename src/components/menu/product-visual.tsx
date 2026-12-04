"use client";
/* eslint-disable @next/next/no-img-element -- фото из public/uploads, размеры заранее неизвестны */
import { useI18n } from "@/i18n/client";

const tints = ["bg-ice", "bg-pink", "bg-peach", "bg-lime-soft"];

/** Фото позиции или стаканчик-заглушка на цветной подложке (как в макете). */
export function ProductVisual({ name, imageUrl, index = 0, className = "" }: { name: string; imageUrl: string | null; index?: number; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${tints[index % tints.length]} ${className}`}>
      {imageUrl ? (
        <img src={imageUrl} alt={name} className="size-full object-cover" />
      ) : (
        <div className="h-[60%] w-[30%] max-w-24 rounded-[20px] bg-white/90" aria-hidden />
      )}
    </div>
  );
}

export function Badge({ badge }: { badge: "NEW" | "HIT" | null }) {
  const { d } = useI18n();
  if (!badge) return null;
  return badge === "NEW" ? (
    <span className="rounded-full bg-lime px-3 py-1 text-xs font-extrabold text-coal">{d.menu.badgeNew}</span>
  ) : (
    <span className="rounded-full bg-orange px-3 py-1 text-xs font-extrabold text-white">{d.menu.badgeHit}</span>
  );
}
