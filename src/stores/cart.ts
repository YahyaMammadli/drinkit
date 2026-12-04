"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartLine = {
  key: string;
  productId: string;
  name: string;
  imageUrl: string | null;
  sizeId: string;
  sizeLabel: string;
  optionIds: string[];
  optionNames: string[];
  unitPrice: number;
  quantity: number;
};

export const MAX_QTY = 20;

type CartState = {
  lines: CartLine[];
  shopId: string | null;
  comment: string;
  add: (line: Omit<CartLine, "key">) => void;
  setQty: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  setShop: (shopId: string) => void;
  setComment: (comment: string) => void;
  clear: () => void;
};

/** Одинаковый напиток с одинаковыми опциями — одна строка. */
const lineKey = (l: { productId: string; sizeId: string; optionIds: string[] }) =>
  [l.productId, l.sizeId, ...[...l.optionIds].sort()].join("|");

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      shopId: null,
      comment: "",
      add: (line) =>
        set((s) => {
          const key = lineKey(line);
          const existing = s.lines.find((l) => l.key === key);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.key === key ? { ...l, ...line, key, quantity: Math.min(MAX_QTY, l.quantity + line.quantity) } : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, key }] };
        }),
      setQty: (key, quantity) =>
        set((s) => ({
          lines:
            quantity <= 0
              ? s.lines.filter((l) => l.key !== key)
              : s.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l)),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      setShop: (shopId) => set({ shopId }),
      setComment: (comment) => set({ comment }),
      clear: () => set({ lines: [], comment: "" }),
    }),
    { name: "drinkit-cart", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

export const cartTotals = (lines: CartLine[]) => ({
  count: lines.reduce((s, l) => s + l.quantity, 0),
  total: lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
});

/** Корзина живёт в localStorage — до гидратации рендерим как пустую, чтобы не было расхождения с SSR. */
export { useHydrated } from "@/lib/use-hydrated";
