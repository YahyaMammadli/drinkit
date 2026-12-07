import "server-only";
import { db } from "@/lib/db";
import type { Menu, MenuProduct } from "@/lib/menu/types";

/** Сколько заказов уже выдано гостям — живая цифра для главной. */
export function countServedOrders() {
  return db.order.count({ where: { status: "COMPLETED" } });
}

/** «Популярное» на главной: сначала хиты и новинки, потом остальное; только то, что можно заказать. */
export function pickPopular(menu: Menu, limit = 4): MenuProduct[] {
  const rank = { HIT: 0, NEW: 1 } as const;
  return menu
    .flatMap((c) => c.products)
    .filter((p) => p.isAvailable)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.badge ? rank[a.p.badge] : 2) - (b.p.badge ? rank[b.p.badge] : 2) || a.i - b.i)
    .slice(0, limit)
    .map(({ p }) => p);
}
