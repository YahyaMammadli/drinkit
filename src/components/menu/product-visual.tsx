"use client";
/* eslint-disable @next/next/no-img-element */
import { useI18n } from "@/i18n/client";

const tints = ["bg-ice", "bg-pink", "bg-peach", "bg-lime-soft"];

export function ProductVisual({ name, imageUrl, index = 0, className = "" }: { name: string; imageUrl: string | null; index?: number; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${tints[index % tints.length]} ${className}`}>
      {imageUrl ? (
        <img src={imageUrl} alt={name} className="size-full object-cover" />
      ) : (
        <svg viewBox="0 0 120 150" aria-hidden className="h-[46%] max-h-40 text-ink/25">
          <path d="M44 22c-6 6 6 10 0 18M60 18c-6 7 6 11 0 20M76 22c-6 6 6 10 0 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 56h76l-8 82a8 8 0 0 1-8 7H38a8 8 0 0 1-8-7z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
          <path d="M16 50h88" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M28 86h64" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
          <circle cx="60" cy="108" r="11" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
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
