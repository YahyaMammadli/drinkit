import type { ProductBadge } from "./badge";
import type { MenuKind } from "./kinds";

/** Меню в виде, который уходит на клиент (без служебных полей). */
export type MenuOption = { id: string; name: string; priceDelta: number };
export type MenuOptionGroup = { id: string; name: string; required: boolean; multiple: boolean; options: MenuOption[] };
export type MenuSize = { id: string; label: string; price: number };
export type MenuProduct = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  /** Уже посчитанный: «Новинка» первые две недели, иначе ручной бейдж */
  badge: ProductBadge | null;
  isAvailable: boolean;
  menu: MenuKind;
  sizes: MenuSize[];
  optionGroups: MenuOptionGroup[];
};
export type MenuCategory = { id: string; name: string; slug: string; products: MenuProduct[] };
export type Menu = MenuCategory[];

export type PublicShop = { id: string; name: string; address: string; openingHours: string; acceptsOrders: boolean };
