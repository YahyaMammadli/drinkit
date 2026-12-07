"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/orders/status-badge";
import { useI18n } from "@/i18n/client";
import { convertRub } from "@/lib/currency/convert";
import { useMoney } from "@/lib/currency/use-money";
import { cardLabel } from "@/lib/payments/card";
import { apiError, http } from "@/lib/http";
import type { OrderView } from "@/lib/orders/types";
import { cn } from "@/lib/utils";
import { SnowCap } from "@/components/winter/snow-cap";
import { WinterSky } from "@/components/winter/winter-sky";
import { itemName } from "@/lib/menu/localize";

const POLL_MS = 5_000;
const STEPS = ["NEW", "PREPARING", "READY", "COMPLETED"] as const;

export function OrderStatus() {
  const { d, t, href, locale } = useI18n();
  const { format } = useMoney();
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    async function load() {
      try {
        const { data } = await http.get<{ order: OrderView }>(`/orders/${id}`);
        if (stopped) return;
        setOrder(data.order);
        setError("");
        // Финальные статусы больше не меняются — опрос не нужен
        if (data.order.status === "COMPLETED" || data.order.status === "CANCELLED") return;
      } catch (e) {
        if (stopped) return;
        const err = apiError(e, d.errors.NETWORK);
        setError(err.message);
        if (err.code === "ORDER_NOT_FOUND") return;
      }
      timer = setTimeout(load, POLL_MS);
    }
    void load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [id, d.errors.NETWORK]);

  if (!order) {
    return error ? (
      <div className="rounded-[28px] bg-card p-8 text-center">
        <p className="font-semibold">{error}</p>
        <Link href={href("/profile")} className="mt-4 inline-block font-bold text-link">{d.order.toMyOrders}</Link>
      </div>
    ) : (
      <div className="h-96 animate-pulse rounded-[28px] bg-card" />
    );
  }

  const cancelled = order.status === "CANCELLED";
  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  const card = cardLabel(order.payment.cardBrand, order.payment.cardLast4);
  return (
    <div className="flex flex-col gap-4">
      <section className={cn("relative overflow-hidden rounded-[28px] p-8 text-center text-white", cancelled ? "bg-coal" : order.status === "READY" ? "bg-success" : "bg-primary")}>
        {!cancelled && order.status !== "READY" && <WinterSky />}
        <p className="relative text-sm font-semibold opacity-75">{t(d.order.number, { number: order.number })} · {d.order.pickupCode}</p>
        <p className="relative mt-2 text-7xl font-extrabold tracking-[8px]">{order.pickupCode}</p>
        <p className="relative mt-4 text-lg font-bold">{d.order.status[order.status]}</p>
        <p className="relative mt-1 text-sm opacity-80">
          {order.status === "CANCELLED" && order.payment.method === "CARD" ? t(d.order.cancelledRefund, { card }) : d.order.hint[order.status]}
        </p>
      </section>

      {!cancelled && (
        <ol className="relative grid grid-cols-4 gap-2 overflow-hidden rounded-[28px] bg-card p-5 winter:pt-7" aria-label={d.order.steps}>
          <SnowCap seasonal />
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col items-center gap-2 text-center">
              <span className={cn("flex size-9 items-center justify-center rounded-full text-sm font-bold", i <= stepIndex ? "bg-primary text-white" : "bg-muted text-faint")}>
                {i < stepIndex ? "✓" : i + 1}
              </span>
              <span className={cn("text-xs font-semibold", i <= stepIndex ? "text-foreground" : "text-faint")}>{d.order.status[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <section className="relative flex flex-col gap-3 overflow-hidden rounded-[28px] bg-card p-6 winter:pt-8">
        <SnowCap seasonal />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-bold">{order.shop.name}</p>
            <p className="text-sm text-muted-foreground">{order.shop.address}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <ul className="flex flex-col gap-2 border-t border-border pt-3">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 text-sm">
              <span>
                <b>{i.quantity} × {itemName(i, locale)}</b>
                <span className="block text-muted-foreground">{[i.sizeLabel, ...i.options.map((o) => o.name)].join(" · ")}</span>
              </span>
              <span className="font-semibold whitespace-nowrap">{format(convertRub(i.unitPrice * i.quantity, order.rate, order.currency), order.currency)}</span>
            </li>
          ))}
        </ul>
        {order.comment && <p className="rounded-[14px] bg-muted px-4 py-3 text-sm">💬 {order.comment}</p>}
        <div className="flex justify-between gap-3 border-t border-border pt-3 text-lg font-extrabold">
          <span>{order.payment.method !== "CARD" ? d.order.totalOnPickup : t(order.payment.status === "REFUNDED" ? d.order.totalRefunded : d.order.totalPaid, { card })}</span>
          <span>{format(order.amount, order.currency)}</span>
        </div>
      </section>
      {error && <p className="text-center text-sm text-danger">{t(d.order.retrying, { error })}</p>}
      <Link href={href("/menu")} className="text-center font-bold text-link">{d.common.backToMenu}</Link>
    </div>
  );
}
