import type { MenuProduct } from "./types";

/**
 * Расчёт строки заказа: проверка выбора и цена.
 * Один и тот же код работает в карточке напитка, в «Повторить заказ» и на сервере при создании заказа.
 */
export type LineSelection = { sizeId: string; optionIds: string[] };

/** Причина, по которой строку нельзя заказать: ключ словаря line.* и параметры. */
export type LineReason = {
  code: "unavailable" | "sizeGone" | "requiredGroup" | "singleGroup" | "optionsChanged";
  params: Record<string, string>;
};

export type LineResult =
  | {
      ok: true;
      sizeLabel: string;
      unitPrice: number;
      options: { id: string; group: string; name: string; priceDelta: number }[];
    }
  | { ok: false; reason: LineReason };

const fail = (code: LineReason["code"], params: Record<string, string>): LineResult => ({ ok: false, reason: { code, params } });

export function priceLine(product: MenuProduct, sel: LineSelection): LineResult {
  if (!product.isAvailable) return fail("unavailable", { name: product.name });
  const size = product.sizes.find((s) => s.id === sel.sizeId);
  if (!size) return fail("sizeGone", { name: product.name });

  const chosen = new Set(sel.optionIds);
  const options: { id: string; group: string; name: string; priceDelta: number }[] = [];
  for (const group of product.optionGroups) {
    const picked = group.options.filter((o) => chosen.has(o.id));
    if (group.required && picked.length === 0) return fail("requiredGroup", { group: group.name.toLowerCase() });
    if (!group.multiple && picked.length > 1) return fail("singleGroup", { group: group.name });
    for (const o of picked) {
      options.push({ id: o.id, group: group.name, name: o.name, priceDelta: o.priceDelta });
      chosen.delete(o.id);
    }
  }
  if (chosen.size > 0) return fail("optionsChanged", { name: product.name });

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

