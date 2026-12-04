"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { defaultSelection, formatPrice, priceLine } from "@/lib/menu/line";
import type { MenuProduct } from "@/lib/menu/types";
import { MAX_QTY, useCart } from "@/stores/cart";
import { Badge, ProductVisual } from "./product-visual";

type Props = { product: MenuProduct; index: number; onClose: () => void };

/** Карточка напитка: размер, опции, количество, живой пересчёт цены (макет 03). */
export function ProductSheet({ product, index, onClose }: Props) {
  const add = useCart((s) => s.add);
  const [sel, setSel] = useState(() => defaultSelection(product));
  const [qty, setQty] = useState(1);
  const line = useMemo(() => priceLine(product, sel), [product, sel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const toggle = (groupId: string, optionId: string) => {
    const group = product.optionGroups.find((g) => g.id === groupId)!;
    const groupIds = new Set(group.options.map((o) => o.id));
    setSel((s) => {
      const has = s.optionIds.includes(optionId);
      if (group.multiple) {
        return { ...s, optionIds: has ? s.optionIds.filter((id) => id !== optionId) : [...s.optionIds, optionId] };
      }
      const others = s.optionIds.filter((id) => !groupIds.has(id));
      // В необязательной одиночной группе повторный клик снимает выбор
      return { ...s, optionIds: has && !group.required ? others : [...others, optionId] };
    });
  };

  function addToCart() {
    if (!line.ok) return;
    add({
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      sizeId: sel.sizeId,
      sizeLabel: line.sizeLabel,
      optionIds: line.options.map((o) => o.id),
      optionNames: line.options.map((o) => o.name),
      unitPrice: line.unitPrice,
      quantity: qty,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[28px] bg-white sm:rounded-[28px]"
      >
        <div className="relative">
          <ProductVisual name={product.name} imageUrl={product.imageUrl} index={index} className="h-60" />
          <div className="absolute top-4 left-4"><Badge badge={product.badge} /></div>
          <button onClick={onClose} aria-label="Закрыть"
            className="absolute top-4 right-4 flex size-10 items-center justify-center rounded-full bg-white text-lg">✕</button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-6">
          <div>
            <h2 className="text-[28px] font-extrabold tracking-[-0.5px]">{product.name}</h2>
            {product.description && <p className="mt-1 text-[15px] text-muted">{product.description}</p>}
          </div>

          {product.sizes.length > 1 && (
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2.5 text-sm font-bold">Объём</legend>
              <div className="flex gap-2 rounded-full bg-mist p-1">
                {product.sizes.map((s) => (
                  <button key={s.id} type="button" onClick={() => setSel({ ...sel, sizeId: s.id })}
                    className={`flex-1 rounded-full px-3 py-2.5 text-sm font-semibold transition-colors ${sel.sizeId === s.id ? "bg-primary text-white" : "text-ink"}`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.optionGroups.map((g) => (
            <fieldset key={g.id} className="flex flex-col gap-2.5">
              <legend className="mb-2.5 text-sm font-bold">
                {g.name} {!g.required && <span className="font-normal text-faint">· по желанию</span>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {g.options.map((o) => {
                  const on = sel.optionIds.includes(o.id);
                  return (
                    <button key={o.id} type="button" aria-pressed={on} onClick={() => toggle(g.id, o.id)}
                      className={`rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold transition-colors ${on ? "border-primary bg-ice text-primary-dark" : "border-line bg-white"}`}>
                      {o.name}{o.priceDelta > 0 && <span className="ml-1 font-normal text-muted">+{o.priceDelta} ₽</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="flex items-center gap-3 border-t border-line p-4 sm:p-6">
          <div className="flex items-center gap-1 rounded-full bg-mist p-1">
            <button type="button" aria-label="Меньше" onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex size-10 items-center justify-center rounded-full bg-white text-xl">−</button>
            <span className="w-8 text-center font-bold">{qty}</span>
            <button type="button" aria-label="Больше" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
              className="flex size-10 items-center justify-center rounded-full bg-white text-xl">+</button>
          </div>
          <Button className="flex-1" disabled={!line.ok} onClick={addToCart}>
            {line.ok ? `В корзину · ${formatPrice(line.unitPrice * qty)}` : line.reason}
          </Button>
        </div>
      </div>
    </div>
  );
}
