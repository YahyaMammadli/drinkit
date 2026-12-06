import "server-only";
import { db } from "@/lib/db";
import { visibleProductWhere } from "./switches";
import type { Menu, MenuProduct, PublicShop } from "./types";

const productInclude = {
  menu: true,
  sizes: { orderBy: { sortOrder: "asc" as const }, select: { id: true, label: true, price: true } },
  optionGroups: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true, name: true, required: true, multiple: true,
      options: { orderBy: { sortOrder: "asc" as const }, select: { id: true, name: true, priceDelta: true } },
    },
  },
};

/**
 * Публичное меню: только позиции включённых меню из видимых категорий.
 * Позиции на стопе показываем (недоступными).
 */
export async function getMenu(): Promise<Menu> {
  const { menu, category } = await visibleProductWhere();
  const categories = await db.category.findMany({
    where: category,
    orderBy: { sortOrder: "asc" },
    select: {
      id: true, name: true, slug: true,
      products: {
        where: { menu },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true, name: true, description: true, imageUrl: true, badge: true, isAvailable: true,
          ...productInclude,
        },
      },
    },
  });
  // Позиции без размеров заказать нельзя — не показываем их вовсе
  return categories
    .map((c) => ({ ...c, products: c.products.filter((p) => p.sizes.length > 0) }))
    .filter((c) => c.products.length > 0);
}

/** Позиции для проверки заказа на сервере: из выключенных меню и скрытых категорий не продаём. */
export async function getProductsForOrder(ids: string[]): Promise<Map<string, MenuProduct>> {
  const products = await db.product.findMany({
    where: { id: { in: ids }, ...(await visibleProductWhere()) },
    select: { id: true, name: true, description: true, imageUrl: true, badge: true, isAvailable: true, ...productInclude },
  });
  return new Map(products.map((p) => [p.id, p]));
}

export async function getPublicShops(): Promise<PublicShop[]> {
  return db.shop.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, address: true, openingHours: true, acceptsOrders: true },
  });
}
