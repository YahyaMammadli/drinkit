"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { useMoney } from "@/lib/currency/use-money";
import { apiError, http } from "@/lib/http";
import { priceLine } from "@/lib/menu/line";
import type { Menu, MenuProduct } from "@/lib/menu/types";
import type { OrderView } from "@/lib/orders/types";
import { useCart } from "@/stores/cart";
import { SnowCap } from "@/components/winter/snow-cap";
import { WinterSky } from "@/components/winter/winter-sky";
import { SnowflakeIcon } from "lucide-react";
import { itemName } from "@/lib/menu/localize";

export function ProfileView() {
  const { d, t, href, intl, locale } = useI18n();
  const { format } = useMoney();
  const router = useRouter();
  const { data: session } = useSession();
  const add = useCart((s) => s.add);
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState("");
  const [repeating, setRepeating] = useState<string | null>(null);
  const dateFmt = new Intl.DateTimeFormat(intl, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  useEffect(() => {
    http.get<{ orders: OrderView[] }>("/orders")
      .then(({ data }) => setOrders(data.orders))
      .catch((e) => setError(apiError(e, d.errors.NETWORK).message));
  }, [d.errors.NETWORK]);

  /** Повтор: собираем корзину по текущему меню и текущим ценам; недоступное пропускаем. */
  async function repeat(order: OrderView) {
    setRepeating(order.id);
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
          skipped.push(itemName(item, locale));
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
        toast.error(d.profile.noneAvailable);
      } else {
        if (skipped.length) toast.warning(t(d.profile.skipped, { list: skipped.join(", ") }));
        router.push(href("/cart"));
      }
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    } finally {
      setRepeating(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[28px] bg-primary p-6 text-white">
        <WinterSky />
        <div className="relative">
          <p className="text-2xl font-extrabold">{session?.user.name ?? "…"}</p>
          <p className="text-sm opacity-75">{session?.user.email}</p>
        </div>
        <div className="relative flex gap-2">
          {session && !session.user.emailVerified && (
            <Button asChild size="sm" className="bg-lime text-coal shadow-none hover:bg-lime/90">
              <Link href={href("/verify-email")}>{d.profile.verifyEmail}</Link>
            </Button>
          )}
          <Button variant="onBrand" size="sm" onClick={() => signOut({ callbackUrl: href("/") })}>{d.common.logout}</Button>
        </div>
      </section>

      <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-[-1px]">
        {d.profile.myOrders}
        <SnowflakeIcon aria-hidden className="hidden size-7 animate-[spin_14s_linear_infinite] text-primary winter:block" />
      </h1>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!orders && !error && <div className="h-40 animate-pulse rounded-[28px] bg-card" />}
      {orders?.length === 0 && (
        <div className="relative overflow-hidden rounded-[28px] bg-card px-6 py-12 text-center">
          <SnowCap seasonal />
          <p className="font-semibold">{d.profile.noOrders}</p>
          <Link href={href("/menu")} className="mt-3 inline-block font-bold text-link">{d.common.openMenu}</Link>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {orders?.map((o) => (
          <li key={o.id} className="relative flex flex-col gap-3 overflow-hidden rounded-[24px] bg-card p-5 winter:pt-7">
            <SnowCap seasonal />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={href(`/orders/${o.id}`)} className="font-bold hover:text-link">
                {t(d.order.number, { number: o.number })} <span className="font-normal text-muted-foreground">· {dateFmt.format(new Date(o.createdAt))}</span>
              </Link>
              <StatusBadge status={o.status} />
            </div>
            <p className="text-sm text-muted-foreground">{o.items.map((i) => `${i.quantity} × ${itemName(i, locale)}`).join(", ")}</p>
            <div className="flex items-center justify-between">
              <span className="font-extrabold">{format(o.amount, o.currency)}</span>
              <Button variant="ghost" size="sm" loading={repeating === o.id} onClick={() => repeat(o)}>
                {repeating === o.id ? d.profile.repeating : d.profile.repeat}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
