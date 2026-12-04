import type { MenuProduct } from "./types";

/**
 * Расчёт строки заказа: проверка выбора и цена.
 * Один и тот же код работает в карточке напитка, в «Повторить заказ» и на сервере при создании заказа.
 */
export type LineSelection = { sizeId: string; optionIds: string[] };

export type LineResult =
  | {
      ok: true;
      sizeLabel: string;
      unitPrice: number;
      options: { id: string; group: string; name: string; priceDelta: number }[];
    }
  | { ok: false; reason: string };

export function priceLine(product: MenuProduct, sel: LineSelection): LineResult {
  if (!product.isAvailable) return { ok: false, reason: `«${product.name}» сейчас нет в наличии` };
  const size = product.sizes.find((s) => s.id === sel.sizeId);
  if (!size) return { ok: false, reason: `Размер для «${product.name}» больше недоступен` };

  const chosen = new Set(sel.optionIds);
  const options: { id: string; group: string; name: string; priceDelta: number }[] = [];
  for (const group of product.optionGroups) {
    const picked = group.options.filter((o) => chosen.has(o.id));
    if (group.required && picked.length === 0) return { ok: false, reason: `Выберите: ${group.name.toLowerCase()}` };
    if (!group.multiple && picked.length > 1) return { ok: false, reason: `В группе «${group.name}» можно выбрать одно` };
    for (const o of picked) {
      options.push({ id: o.id, group: group.name, name: o.name, priceDelta: o.priceDelta });
      chosen.delete(o.id);
    }
  }
  if (chosen.size > 0) return { ok: false, reason: `Опции для «${product.name}» изменились` };

  const unitPrice = size.price + options.reduce((s, o) => s + o.priceDelta, 0);
  return { ok: true, sizeLabel: size.label, unitPrice, options };
}

/** Выбор по умолчанию: первый размер и первая опция в обязательных группах. */
export function defaultSelection(product: MenuProduct): LineSelection {
  return {
    sizeId: product.sizes[0]?.id ?? "",
    optionIds: product.optionGroups.filter((g) => g.required && g.options[0]).map((g) => g.options[0].id),
  };
}

export const formatPrice = (rub: number) => `${rub.toLocaleString("ru-RU")} ₽`;
