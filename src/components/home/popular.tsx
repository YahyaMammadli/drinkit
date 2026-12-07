"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FloatingCart, ProductCard } from "@/components/menu/menu-view";
import { ProductSheet } from "@/components/menu/product-sheet";
import { useI18n } from "@/i18n/client";
import type { MenuProduct } from "@/lib/menu/types";
import { Reveal, SectionTitle } from "./reveal";

/** Несколько позиций из меню; карточка открывается прямо на главной. */
export function Popular({ products }: { products: MenuProduct[] }) {
  const { d, href } = useI18n();
  const p = d.home.popular;
  const [open, setOpen] = useState<{ product: MenuProduct; index: number } | null>(null);
  if (products.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-[1280px] px-6 py-20 lg:px-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle kicker={p.kicker} title={p.title} />
        <Link href={href("/menu")} className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-bold text-primary ring-2 ring-primary/25 transition-colors hover:bg-ice">
          {p.all} <ArrowRightIcon className="size-4" />
        </Link>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {products.map((product, i) => (
          <Reveal key={product.id} delay={i * 90} className="grid">
            <ProductCard product={product} index={i} onOpen={() => setOpen({ product, index: i })} />
          </Reveal>
        ))}
      </div>
      <ProductSheet product={open?.product ?? null} index={open?.index ?? 0} onClose={() => setOpen(null)} />
      <FloatingCart />
    </section>
  );
}
