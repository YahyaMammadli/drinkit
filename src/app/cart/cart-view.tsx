"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { ProductVisual } from "@/components/menu/product-visual";
import { Button } from "@/components/ui/button";
import { apiError, http } from "@/lib/http";
import { formatPrice } from "@/lib/menu/line";
import type { PublicShop } from "@/lib/menu/types";
import { MAX_QTY, cartTotals, useCart, useHydrated } from "@/stores/cart";

export function CartView() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { data: session, status } = useSession();
  const { lines, shopId, comment, setQty, remove, setShop, setComment, clear } = useCart();
  const [shops, setShops] = useState<PublicShop[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { total } = cartTotals(lines);

  useEffect(() => {
    http.get<{ shops: PublicShop[] }>("/shops").then(({ data }) => setShops(data.shops)).catch(() => setShops([]));
  }, []);

  const openShops = shops?.filter((s) => s.acceptsOrders) ?? [];
  // Единственная открытая кофейня выбирается сама; выбранная ранее, но закрытая — сбрасывается
  const selectedShop = openShops.find((s) => s.id === shopId) ?? (openShops.length === 1 ? openShops[0] : undefined);

  if (!hydrated) return <div className="mt-8 h-40 animate-pulse rounded-[28px] bg-white" />;

  if (lines.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-4 rounded-[28px] bg-white px-6 py-16 text-center">
        <p className="text-lg font-semibold">В корзине пока пусто</p>
        <Link href="/#menu" className="rounded-full bg-primary px-8 py-4 font-bold text-white shadow-primary">Открыть меню</Link>
      </div>
    );
  }

  async function checkout() {
    setError("");
    if (status !== "authenticated") {
      router.push("/login?callbackUrl=/cart");
      return;
    }
    if (!selectedShop) {
      setError("Выберите кофейню");
      return;
    }
    setLoading(true);
    try {
      const { data } = await http.post<{ order: { id: string } }>("/orders", {
        shopId: selectedShop.id,
        comment,
        items: lines.map((l) => ({ productId: l.productId, sizeId: l.sizeId, optionIds: l.optionIds, quantity: l.quantity })),
      });
      clear();
      router.push(`/orders/${data.order.id}`);
    } catch (e) {
      const err = apiError(e);
      setError(err.message);
      setLoading(false);
    }
  }

  const notVerified = status === "authenticated" && !session?.user.emailVerified;

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-[1fr_320px]">
      <ul className="flex flex-col gap-3">
        {lines.map((l, i) => (
          <li key={l.key} className="flex gap-4 rounded-[24px] bg-white p-3 pr-5">
            <ProductVisual name={l.name} imageUrl={l.imageUrl} index={i} className="size-20 shrink-0 rounded-[18px]" />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold">{l.name}</span>
                <button onClick={() => remove(l.key)} aria-label={`Удалить ${l.name}`} className="text-faint hover:text-danger">✕</button>
              </div>
              <span className="text-sm text-muted">{[l.sizeLabel, ...l.optionNames].join(" · ")}</span>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex items-center gap-1 rounded-full bg-mist p-1">
                  <button aria-label="Меньше" onClick={() => setQty(l.key, l.quantity - 1)} className="flex size-8 items-center justify-center rounded-full bg-white">−</button>
                  <span className="w-7 text-center text-sm font-bold">{l.quantity}</span>
                  <button aria-label="Больше" disabled={l.quantity >= MAX_QTY} onClick={() => setQty(l.key, l.quantity + 1)} className="flex size-8 items-center justify-center rounded-full bg-white disabled:opacity-40">+</button>
                </div>
                <span className="font-extrabold">{formatPrice(l.unitPrice * l.quantity)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="flex h-fit flex-col gap-4 rounded-[28px] bg-white p-6">
        {shops && openShops.length === 0 && (
          <p className="rounded-[14px] bg-pink px-4 py-3 text-sm font-medium">Сейчас кофейни не принимают онлайн-заказы.</p>
        )}
        {openShops.length > 1 && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#444]">Кофейня</span>
            <select value={selectedShop?.id ?? ""} onChange={(e) => setShop(e.target.value)}
              className="rounded-[14px] bg-mist px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-primary">
              <option value="" disabled>Выберите кофейню</option>
              {openShops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {selectedShop && (
          <div className="text-sm">
            <p className="font-semibold">{selectedShop.name}</p>
            <p className="text-muted">{selectedShop.address} · {selectedShop.openingHours}</p>
          </div>
        )}
        <div className="flex flex-col gap-1 rounded-[14px] bg-mist px-4 py-3 text-sm">
          <span>⏱ Как можно скорее</span>
          <span>💳 Оплата при получении</span>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-[#444]">Комментарий</span>
          <textarea value={comment} maxLength={300} rows={2} onChange={(e) => setComment(e.target.value)}
            placeholder="Например: без крышки" className="resize-none rounded-[14px] bg-mist px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-primary" />
        </label>
        <div className="flex items-center justify-between text-lg font-extrabold">
          <span>Итого</span><span>{formatPrice(total)}</span>
        </div>
        {notVerified && (
          <p className="rounded-[14px] bg-lime px-4 py-3 text-sm font-medium">
            Чтобы оформить заказ, <Link href="/verify-email" className="font-bold underline">подтвердите почту</Link>.
          </p>
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button onClick={checkout} loading={loading} disabled={notVerified || (shops !== null && openShops.length === 0)}>
          {status === "authenticated" ? "Оформить заказ" : "Войти и оформить"}
        </Button>
      </aside>
    </div>
  );
}
