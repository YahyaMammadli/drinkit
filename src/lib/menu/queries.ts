import "server-only";
import { db } from "@/lib/db";
import { visibleProductWhere } from "./switches";
import type { Locale } from "@/i18n/config";
import { productBadge } from "./badge";
import { localDescription, localName, localShop, localSize } from "./localize";
import type { Menu, MenuProduct, PublicShop } from "./types";

const productInclude = {
  menu: true,
  badge: true,
  createdAt: true,
  sizes: { orderBy: { sortOrder: "asc" as const }, select: { id: true, label: true, price: true } },
  optionGroups: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true, name: true, nameEn: true, nameAz: true, required: true, multiple: true,
      options: { orderBy: { sortOrder: "asc" as const }, select: { id: true, name: true, nameEn: true, nameAz: true, priceDelta: true } },
    },
  },
};

export async function getMenu(locale: Locale): Promise<Menu> {
  const { menu, category } = await visibleProductWhere();
  const categories = await db.category.findMany({
    where: category,
    orderBy: { sortOrder: "asc" },
    select: {
      id: true, name: true, nameEn: true, nameAz: true, slug: true,
      products: {
        where: { menu },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true, name: true, description: true, imageUrl: true, isAvailable: true,
          nameEn: true, nameAz: true, descriptionEn: true, descriptionAz: true,
          ...productInclude,
        },
      },
    },
  });
  return categories
    .map(({ nameEn, nameAz, ...c }) => ({
      ...c,
      name: localName({ name: c.name, nameEn, nameAz }, locale),
      products: c.products
        .filter((p) => p.sizes.length > 0)
        .map(({ nameEn, nameAz, descriptionEn, descriptionAz, createdAt, sizes, optionGroups, ...p }) => ({
          ...p,
          sizes: sizes.map((s) => ({ ...s, label: localSize(s.label, locale) })),
          optionGroups: optionGroups.map(({ nameEn, nameAz, options, ...g }) => ({
            ...g,
            name: localName({ name: g.name, nameEn, nameAz }, locale),
            options: options.map(({ nameEn, nameAz, ...o }) => ({ ...o, name: localName({ name: o.name, nameEn, nameAz }, locale) })),
          })),
          badge: productBadge({ badge: p.badge, createdAt }),
          name: localName({ name: p.name, nameEn, nameAz }, locale),
          description: localDescription({ description: p.description, descriptionEn, descriptionAz }, locale),
        })),
    }))
    .filter((c) => c.products.length > 0);
}

export async function getProductsForOrder(ids: string[]): Promise<Map<string, MenuProduct>> {
  const products = await db.product.findMany({
    where: { id: { in: ids }, ...(await visibleProductWhere()) },
    select: { id: true, name: true, description: true, imageUrl: true, isAvailable: true, ...productInclude },
  });
  return new Map(products.map(({ createdAt, ...p }) => [p.id, { ...p, badge: productBadge({ badge: p.badge, createdAt }) }]));
}

export async function getPublicShops(locale: Locale): Promise<PublicShop[]> {
  const shops = await db.shop.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, nameEn: true, nameAz: true, address: true, addressEn: true, addressAz: true,
      openingHours: true, openingHoursEn: true, openingHoursAz: true, acceptsOrders: true,
    },
  });
  return shops.map((s) => localShop(s, locale));
}
