"use client";

import { MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import { useMoney } from "@/lib/currency/use-money";
import { defaultSelection, priceLine } from "@/lib/menu/line";
import type { MenuProduct } from "@/lib/menu/types";
import { cn } from "@/lib/utils";
import { MAX_QTY, useCart } from "@/stores/cart";
import { Badge, ProductVisual } from "./product-visual";

type Props = { product: MenuProduct | null; index: number; onClose: () => void };

/** Карточка напитка (макет 03) на shadcn Dialog: размер, опции, количество, живой пересчёт цены. */
export function ProductSheet({ product, index, onClose }: Props) {
  return (
    <Dialog open={product !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[92vh] max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[28px] p-0 sm:max-w-[520px]">
        {/* key сбрасывает выбор при открытии другой позиции */}
        {product && <SheetBody key={product.id} product={product} index={index} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function SheetBody({ product, index, onClose }: { product: MenuProduct; index: number; onClose: () => void }) {
  const { d, t } = useI18n();
  const { money } = useMoney();
  const add = useCart((s) => s.add);
  const [sel, setSel] = useState(() => defaultSelection(product));
  const [qty, setQty] = useState(1);
  const line = useMemo(() => priceLine(product, sel), [product, sel]);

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
    <div className="flex max-h-[92vh] flex-col">
      <div className="relative shrink-0">
        <ProductVisual name={product.name} imageUrl={product.imageUrl} index={index} className="h-56" />
        <div className="absolute top-4 left-4"><Badge badge={product.badge} /></div>
        <DialogClose asChild>
          <Button variant="outline" size="icon" className="absolute top-4 right-4 border-0" aria-label={d.common.close}>
            <XIcon />
          </Button>
        </DialogClose>
      </div>

      <div className="flex flex-col gap-5 overflow-y-auto p-6">
        <div>
          <DialogTitle className="text-[28px] font-extrabold tracking-[-0.5px]">{product.name}</DialogTitle>
          <DialogDescription className={cn("mt-1 text-[15px] text-muted-foreground", !product.description && "sr-only")}>
            {product.description || product.name}
          </DialogDescription>
        </div>

        {product.sizes.length > 1 && (
          <fieldset>
            <legend className="mb-2.5 text-sm font-bold">{d.menu.size}</legend>
            <div className="flex gap-1 rounded-full bg-muted p-1">
              {product.sizes.map((s) => (
                <button key={s.id} type="button" aria-pressed={sel.sizeId === s.id} onClick={() => setSel({ ...sel, sizeId: s.id })}
                  className={cn("flex-1 rounded-full px-3 py-2.5 text-sm font-semibold transition-colors", sel.sizeId === s.id ? "bg-primary text-white" : "text-foreground hover:bg-accent")}>
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {product.optionGroups.map((g) => (
          <fieldset key={g.id}>
            <legend className="mb-2.5 text-sm font-bold">
              {g.name} {!g.required && <span className="font-normal text-faint">· {d.common.optional}</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
              {g.options.map((o) => {
                const on = sel.optionIds.includes(o.id);
                return (
                  <button key={o.id} type="button" aria-pressed={on} onClick={() => toggle(g.id, o.id)}
                    className={cn("rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold transition-colors", on ? "border-primary bg-accent text-link" : "border-border bg-card hover:bg-muted")}>
                    {o.name}{o.priceDelta > 0 && <span className="ml-1 font-normal text-muted-foreground">+{money(o.priceDelta)}</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-border p-4 sm:p-6">
        <div className="flex items-center gap-1 rounded-full bg-muted p-1">
          <Button variant="outline" size="icon" className="border-0" aria-label={d.common.less} onClick={() => setQty((q) => Math.max(1, q - 1))}><MinusIcon /></Button>
          <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
          <Button variant="outline" size="icon" className="border-0" aria-label={d.common.more} disabled={qty >= MAX_QTY} onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}><PlusIcon /></Button>
        </div>
        <Button className="min-w-0 flex-1 whitespace-normal" disabled={!line.ok} onClick={addToCart}>
          {line.ok ? t(d.menu.addToCart, { price: money(line.unitPrice * qty) }) : t(d.line[line.reason.code], line.reason.params)}
        </Button>
      </div>
    </div>
  );
}
