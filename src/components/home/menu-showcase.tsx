"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FloatingCart, ProductCard } from "@/components/menu/menu-view";
import { ProductSheet } from "@/components/menu/product-sheet";
import { useI18n } from "@/i18n/client";
import type { Menu, MenuProduct } from "@/lib/menu/types";
import { cn } from "@/lib/utils";
import { SectionHead, WRAP } from "./editorial";

const LIMIT = 8;

export function MenuShowcase({ menu }: { menu: Menu }) {
  const { d, href } = useI18n();
  const e = d.home.editorial.menu;
  const categories = menu.filter((c) => c.products.length > 0);
  const [active, setActive] = useState(categories[0]?.slug);
  const [open, setOpen] = useState<{ product: MenuProduct; index: number } | null>(null);
  if (categories.length === 0) return null;
  const current = categories.find((c) => c.slug === active) ?? categories[0];
  const products = current.products.slice(0, LIMIT);

  return (
    <section id="menu-preview" className={`${WRAP} scroll-mt-20 py-24 md:py-36`}>
      <SectionHead index={2} label={e.label} title={e.title}>{e.text}</SectionHead>
      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-b border-line">
        <div role="tablist" aria-label={e.label} className="-mb-px flex gap-6 overflow-x-auto md:gap-10">
          {categories.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={c.slug === current.slug} onClick={() => setActive(c.slug)}
              className={cn("relative shrink-0 pb-4 text-lg font-bold tracking-[-0.02em] transition-colors md:text-xl",
                c.slug === current.slug ? "text-ink" : "text-muted-foreground hover:text-ink")}>
              {c.name}
              <sup className="ml-1 text-xs tabular-nums">{c.products.length}</sup>
              <span aria-hidden className={cn("absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary transition-transform duration-500 winter:bg-berry",
                c.slug === current.slug ? "scale-x-100" : "scale-x-0")} />
            </button>
          ))}
        </div>
        <Link href={href("/menu")} className="group mb-4 inline-flex items-center gap-2 font-bold text-primary winter:text-berry">
          {d.home.popular.all} <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
      <div key={current.slug} role="tabpanel" className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
        {products.map((product, i) => (
          <div key={product.id} className="grid animate-in fade-in-0 slide-in-from-bottom-4 duration-500 fill-mode-backwards" style={{ animationDelay: `${i * 60}ms` }}>
            <ProductCard product={product} index={i} onOpen={() => setOpen({ product, index: i })} />
          </div>
        ))}
      </div>
      <ProductSheet product={open?.product ?? null} index={open?.index ?? 0} onClose={() => setOpen(null)} />
      <FloatingCart />
    </section>
  );
}
