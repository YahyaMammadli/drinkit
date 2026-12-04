"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/orders/status-badge";
import { apiError, http } from "@/lib/http";
import { formatPrice, priceLine } from "@/lib/menu/line";
import type { Menu, MenuProduct } from "@/lib/menu/types";
import type { OrderView } from "@/lib/orders/types";
import { useCart } from "@/stores/cart";

const dateFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function ProfileView() {
  const router = useRouter();
  const { data: session } = useSession();
  const add = useCart((s) => s.add);
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [repeating, setRepeating] = useState<string | null>(null);

  useEffect(() => {
    http.get<{ orders: OrderView[] }>("/orders")
      .then(({ data }) => setOrders(data.orders))
      .catch((e) => setError(apiError(e).message));
  }, []);

  /** Повтор: собираем корзину по текущему меню и текущим ценам; недоступное пропускаем. */
  async function repeat(order: OrderView) {
    setRepeating(order.id);
    setNotice("");
    try {
      const { data } = await http.get<{ menu: Menu }>("/menu");
      const products = new Map<string, MenuProduct>(data.menu.flatMap((c) => c.products.map((p) => [p.id, p] as const)));
      const skipped: string[] = [];
      let added = 0;
      for (const item of order.items) {
        const product = item.productId ? products.get(item.productId) : undefined;
        const sel = { sizeId: item.sizeId ?? "", optionIds: item.options.map((o) => o.id) };
        const line = product ? priceLine(product, sel) : null;
        if (!product || !line?.ok) {
          skipped.push(item.productName);
          continue;
        }
        add({
          productId: product.id, name: product.name, imageUrl: product.imageUrl,
          sizeId: sel.sizeId, sizeLabel: line.sizeLabel,
          optionIds: line.options.map((o) => o.id), optionNames: line.options.map((o) => o.name),
          unitPrice: line.unitPrice, quantity: item.quantity,
        });
        added++;
      }
      if (added === 0) {
        setNotice("Позиций из этого заказа сейчас нет в меню.");
      } else if (skipped.length) {
        setNotice(`Добавлено в корзину. Недоступны: ${skipped.join(", ")}.`);
        setTimeout(() => router.push("/cart"), 1500);
      } else {
        router.push("/cart");
      }
    } catch (e) {
      setNotice(apiError(e).message);
    } finally {
      setRepeating(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-primary p-6 text-white">
        <div>
          <p className="text-2xl font-extrabold">{session?.user.name ?? "…"}</p>
          <p className="text-sm opacity-75">{session?.user.email}</p>
        </div>
        <div className="flex gap-2">
          {session && !session.user.emailVerified && (
            <Link href="/verify-email" className="rounded-full bg-lime px-5 py-2 text-sm font-bold text-ink">Подтвердить почту</Link>
          )}
          <button onClick={() => signOut({ callbackUrl: "/" })} className="rounded-full bg-white/15 px-5 py-2 text-sm font-semibold">Выйти</button>
        </div>
      </section>

      <h1 className="text-3xl font-extrabold tracking-[-1px]">Мои заказы</h1>
      {notice && <p role="status" className="rounded-[14px] bg-lime px-4 py-3 text-sm font-medium">{notice}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!orders && !error && <div className="h-40 animate-pulse rounded-[28px] bg-white" />}
      {orders?.length === 0 && (
        <div className="rounded-[28px] bg-white px-6 py-12 text-center">
          <p className="font-semibold">Заказов пока нет</p>
          <Link href="/#menu" className="mt-3 inline-block font-bold text-primary">Открыть меню</Link>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {orders?.map((o) => (
          <li key={o.id} className="flex flex-col gap-3 rounded-[24px] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/orders/${o.id}`} className="font-bold hover:text-primary">
                Заказ №{o.number} <span className="font-normal text-muted">· {dateFmt.format(new Date(o.createdAt))}</span>
              </Link>
              <StatusBadge status={o.status} />
            </div>
            <p className="text-sm text-muted">{o.items.map((i) => `${i.quantity} × ${i.productName}`).join(", ")}</p>
            <div className="flex items-center justify-between">
              <span className="font-extrabold">{formatPrice(o.total)}</span>
              <button onClick={() => repeat(o)} disabled={repeating === o.id}
                className="rounded-full bg-mist px-5 py-2 text-sm font-semibold hover:bg-ice disabled:opacity-50">
                {repeating === o.id ? "Собираем…" : "↻ Повторить заказ"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
