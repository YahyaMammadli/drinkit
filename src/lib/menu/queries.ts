import "server-only";
import { db } from "@/lib/db";
import { getSiteSettings, visibleCategoryWhere } from "@/lib/site/settings";
import type { Menu, MenuProduct, PublicShop } from "./types";

const productInclude = {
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
 * Публичное меню: скрытые категории не показываем, позиции на стопе — показываем (недоступными).
 * Зимние категории — только при включённой зимней теме, и тогда первыми.
 */
export async function getMenu(): Promise<Menu> {
  const { winterMode } = await getSiteSettings();
  const categories = await db.category.findMany({
    where: visibleCategoryWhere(winterMode),
    orderBy: [{ winterOnly: "desc" }, { sortOrder: "asc" }],
    select: {
      id: true, name: true, slug: true, winterOnly: true,
      products: {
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

/** Позиции для проверки заказа на сервере: из скрытых (и зимних вне зимы) категорий не продаём. */
export async function getProductsForOrder(ids: string[]): Promise<Map<string, MenuProduct>> {
  const { winterMode } = await getSiteSettings();
  const products = await db.product.findMany({
    where: { id: { in: ids }, category: visibleCategoryWhere(winterMode) },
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
