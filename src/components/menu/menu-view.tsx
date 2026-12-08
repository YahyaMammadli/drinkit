"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { useMoney } from "@/lib/currency/use-money";
import type { Menu, MenuProduct } from "@/lib/menu/types";
import { cn } from "@/lib/utils";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";
import { ProductSheet } from "./product-sheet";
import { SnowCap } from "@/components/winter/snow-cap";
import { MenuKindTag } from "./menu-kind";
import { Badge, ProductVisual } from "./product-visual";

export function MenuView({ menu }: { menu: Menu }) {
  const { d } = useI18n();
  const [open, setOpen] = useState<{ product: MenuProduct; index: number } | null>(null);
  const [active, setActive] = useState(menu[0]?.slug);
  let index = 0;

  if (menu.length === 0) return <p className="mt-6 text-muted-foreground">{d.home.menuSoon}</p>;

  return (
    <>
      <nav className="sticky top-[72px] z-20 -mx-5 mt-12 flex gap-6 overflow-x-auto border-b border-line bg-background/90 px-5 backdrop-blur-xl sm:-mx-8 sm:px-8 md:gap-10 lg:-mx-14 lg:px-14 winter:top-[96px]">
        {menu.map((c) => (
          <a key={c.id} href={`#${c.slug}`} onClick={() => setActive(c.slug)} aria-current={active === c.slug || undefined}
            className={cn("relative shrink-0 py-4 text-lg font-bold tracking-[-0.02em] transition-colors", active === c.slug ? "text-ink" : "text-muted-foreground hover:text-ink")}>
            {c.name}
            <span aria-hidden className={cn("absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary transition-transform duration-500 winter:bg-berry", active === c.slug ? "scale-x-100" : "scale-x-0")} />
          </a>
        ))}
      </nav>

      {menu.map((c) => (
        <section key={c.id} id={c.slug} className="scroll-mt-40 pt-14">
          <h3 className="mb-8 flex items-baseline gap-4 text-3xl font-extrabold tracking-[-0.04em] md:text-4xl">
            {c.name}<sup className="text-sm font-bold text-muted-foreground tabular-nums">{c.products.length}</sup>
          </h3>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
            {c.products.map((p) => {
              const i = index++;
              return <ProductCard key={p.id} product={p} index={i} onOpen={() => setOpen({ product: p, index: i })} />;
            })}
          </div>
        </section>
      ))}

      <ProductSheet product={open?.product ?? null} index={open?.index ?? 0} onClose={() => setOpen(null)} />
      <FloatingCart />
    </>
  );
}

export function ProductCard({ product: p, index, onOpen }: { product: MenuProduct; index: number; onOpen: () => void }) {
  const { d, t } = useI18n();
  const { money } = useMoney();
  const from = Math.min(...p.sizes.map((s) => s.price));
  const many = p.sizes.length > 1 || p.optionGroups.length > 0;
  const winter = p.menu === "WINTER";
  return (
    <button type="button" onClick={onOpen}
      className={cn("group flex flex-col text-left", !p.isAvailable && "opacity-55")}>
      <div className="relative overflow-hidden rounded-[4px]">
        <ProductVisual name={p.name} imageUrl={p.imageUrl} index={winter ? 0 : index}
          className={cn("aspect-[4/5] transition-transform duration-700 ease-(--ease-editorial) group-hover:scale-[1.04]", winter && "bg-[linear-gradient(170deg,#dce8fd,#f6f9ff)] dark:bg-[linear-gradient(170deg,#1b2850,#151c30)]")} />
        {winter && <SnowCap />}
        <div className="absolute top-3 left-3"><Badge badge={p.badge} /></div>
        {p.menu !== "PERMANENT" && <MenuKindTag kind={p.menu} className="absolute top-3 right-3 z-[2] shadow-sm" />}
        {p.isAvailable && (
          <span aria-hidden className="absolute right-3 bottom-3 grid size-11 translate-y-2 place-items-center rounded-full bg-primary text-2xl text-white opacity-0 shadow-primary transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 max-lg:translate-y-0 max-lg:opacity-100 winter:bg-berry">
            +
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-base font-extrabold tracking-[-0.02em] sm:text-xl">{p.name}</span>
          <span className="shrink-0 text-sm font-bold tabular-nums sm:text-base">
            {p.isAvailable ? (many ? t(d.menu.from, { price: money(from) }) : money(from)) : d.menu.unavailable}
          </span>
        </div>
        <span className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">{p.description}</span>
      </div>
    </button>
  );
}

export function FloatingCart() {
  const { d, t, href, plural } = useI18n();
  const { money } = useMoney();
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const { count, total } = cartTotals(lines);
  if (!hydrated || count === 0) return null;
  return (
    <Link href={href("/cart")}
      className="fixed bottom-6 left-1/2 z-30 flex w-[min(420px,calc(100%-32px))] -translate-x-1/2 items-center justify-between gap-3 rounded-full bg-primary px-7 py-4 font-bold text-white shadow-primary">
      <span>{t(d.menu.cartBar, { count, items: plural(count, d.menu.items) })}</span>
      <span className="font-extrabold">{money(total)}</span>
    </Link>
  );
}
