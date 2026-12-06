"use client";

import { SnowflakeIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { useMoney } from "@/lib/currency/use-money";
import type { Menu, MenuProduct } from "@/lib/menu/types";
import { cn } from "@/lib/utils";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";
import { ProductSheet } from "./product-sheet";
import { Badge, ProductVisual } from "./product-visual";

export function MenuView({ menu }: { menu: Menu }) {
  const { d, t } = useI18n();
  const { money } = useMoney();
  const [open, setOpen] = useState<{ product: MenuProduct; index: number } | null>(null);
  const [active, setActive] = useState(menu[0]?.slug);
  let index = 0;

  if (menu.length === 0) return <p className="mt-6 text-muted-foreground">{d.home.menuSoon}</p>;

  return (
    <>
      <nav className="sticky top-0 z-20 -mx-6 mt-6 flex gap-2.5 overflow-x-auto bg-background px-6 py-3 lg:-mx-16 lg:px-16">
        {menu.map((c) => (
          <a key={c.id} href={`#${c.slug}`} onClick={() => setActive(c.slug)}
            className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold", active === c.slug ? "bg-primary text-white" : "bg-card text-foreground", c.winterOnly && active !== c.slug && "bg-[linear-gradient(135deg,#dce8fd,#ffffff)] text-primary ring-1 ring-[#bcd2fb] dark:bg-[linear-gradient(135deg,#1b2850,#151c30)] dark:text-[#9fb6ff] dark:ring-[#2b3c70]")}>
            {c.winterOnly && <SnowflakeIcon className="size-4" aria-hidden />}
            {c.name}
          </a>
        ))}
      </nav>

      {menu.map((c) => (
        <section key={c.id} id={c.slug} className="scroll-mt-20 pt-8">
          <h3 className="mb-4 flex items-center gap-2.5 text-2xl font-extrabold tracking-[-0.5px]">
            {c.winterOnly && <SnowflakeIcon className="size-6 text-primary" aria-hidden />}
            {c.name}
            {c.winterOnly && <span className="rounded-full bg-berry px-3 py-1 text-xs font-extrabold tracking-normal text-white">{d.winter.menuBadge}</span>}
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {c.products.map((p) => {
              const i = index++;
              const from = Math.min(...p.sizes.map((s) => s.price));
              const many = p.sizes.length > 1 || p.optionGroups.length > 0;
              return (
                <button key={p.id} type="button" onClick={() => setOpen({ product: p, index: i })}
                  className={cn("group flex flex-col overflow-hidden rounded-[28px] bg-card text-left transition-shadow hover:shadow-card", !p.isAvailable && "opacity-55", c.winterOnly && "ring-2 ring-[#cfe0ff] dark:ring-[#2b3c70]")}>
                  <div className="relative">
                    <ProductVisual name={p.name} imageUrl={p.imageUrl} index={c.winterOnly ? 0 : i} className={cn("h-36 sm:h-44", c.winterOnly && "bg-[linear-gradient(170deg,#dce8fd,#f6f9ff)] dark:bg-[linear-gradient(170deg,#1b2850,#151c30)]")} />
                    {c.winterOnly && <SnowCap />}
                    <div className="absolute top-3 left-3"><Badge badge={p.badge} /></div>
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <span className="text-base font-bold sm:text-xl">{p.name}</span>
                    <span className="mt-1 line-clamp-2 text-xs text-muted-foreground sm:text-sm">{p.description}</span>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                      <span className="font-extrabold sm:text-lg">
                        {p.isAvailable ? (many ? t(d.menu.from, { price: money(from) }) : money(from)) : d.menu.unavailable}
                      </span>
                      {p.isAvailable && (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-2xl text-white group-hover:bg-primary-dark">+</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <ProductSheet product={open?.product ?? null} index={open?.index ?? 0} onClose={() => setOpen(null)} />
      <FloatingCart />
    </>
  );
}

/** Снежная шапка, «стекающая» с верхнего края карточки зимней позиции. */
function SnowCap() {
  return (
    <svg aria-hidden viewBox="0 0 200 26" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-5 w-full drop-shadow-[0_2px_2px_rgba(80,110,190,0.18)]">
      <path d="M0 0h200v10c-8 0-10 9-18 9s-8-7-16-7-10 12-20 12-9-10-18-10-8 6-16 6-10-9-20-9-9 13-19 13-8-9-17-9-10 6-18 6-8-10-18-10-8 6-12 6-8-6-14-6-8 5-14 5z" className="fill-white dark:fill-[#e6eeff]" />
    </svg>
  );
}

function FloatingCart() {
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
