"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/menu/line";
import type { Menu, MenuProduct } from "@/lib/menu/types";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";
import { ProductSheet } from "./product-sheet";
import { Badge, ProductVisual } from "./product-visual";

const plural = (n: number) =>
  n % 10 === 1 && n % 100 !== 11 ? "позиция" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "позиции" : "позиций";

export function MenuView({ menu }: { menu: Menu }) {
  const [open, setOpen] = useState<{ product: MenuProduct; index: number } | null>(null);
  const [active, setActive] = useState(menu[0]?.slug);
  let index = 0;

  if (menu.length === 0) return <p className="mt-6 text-muted">Меню скоро появится.</p>;

  return (
    <>
      <nav className="sticky top-0 z-20 -mx-6 mt-6 flex gap-2.5 overflow-x-auto bg-mist px-6 py-3 lg:-mx-16 lg:px-16">
        {menu.map((c) => (
          <a key={c.id} href={`#${c.slug}`} onClick={() => setActive(c.slug)}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold ${active === c.slug ? "bg-primary text-white" : "bg-white text-ink"}`}>
            {c.name}
          </a>
        ))}
      </nav>

      {menu.map((c) => (
        <section key={c.id} id={c.slug} className="scroll-mt-20 pt-8">
          <h3 className="mb-4 text-2xl font-extrabold tracking-[-0.5px]">{c.name}</h3>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {c.products.map((p) => {
              const i = index++;
              const from = Math.min(...p.sizes.map((s) => s.price));
              const many = p.sizes.length > 1 || p.optionGroups.length > 0;
              return (
                <button key={p.id} type="button" onClick={() => setOpen({ product: p, index: i })}
                  className={`group flex flex-col overflow-hidden rounded-[28px] bg-white text-left transition-shadow hover:shadow-card ${p.isAvailable ? "" : "opacity-55"}`}>
                  <div className="relative">
                    <ProductVisual name={p.name} imageUrl={p.imageUrl} index={i} className="h-36 sm:h-44" />
                    <div className="absolute top-3 left-3"><Badge badge={p.badge} /></div>
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <span className="text-base font-bold sm:text-xl">{p.name}</span>
                    <span className="mt-1 line-clamp-2 text-xs text-muted sm:text-sm">{p.description}</span>
                    <div className="mt-auto flex items-center justify-between pt-4">
                      <span className="font-extrabold sm:text-lg">
                        {p.isAvailable ? `${many ? "от " : ""}${formatPrice(from)}` : "Нет в наличии"}
                      </span>
                      {p.isAvailable && (
                        <span className="flex size-10 items-center justify-center rounded-full bg-primary text-2xl text-white group-hover:bg-primary-dark">+</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {open && <ProductSheet product={open.product} index={open.index} onClose={() => setOpen(null)} />}
      <FloatingCart />
    </>
  );
}

function FloatingCart() {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const { count, total } = cartTotals(lines);
  if (!hydrated || count === 0) return null;
  return (
    <Link href="/cart"
      className="fixed bottom-6 left-1/2 z-30 flex w-[min(400px,calc(100%-32px))] -translate-x-1/2 items-center justify-between rounded-full bg-primary px-7 py-4 font-bold text-white shadow-primary">
      <span>Корзина · {count} {plural(count)}</span>
      <span className="font-extrabold">{formatPrice(total)}</span>
    </Link>
  );
}
