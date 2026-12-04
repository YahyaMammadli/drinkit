"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/orders/status-badge";
import { apiError, http } from "@/lib/http";
import { formatPrice } from "@/lib/menu/line";
import type { OrderView } from "@/lib/orders/types";
import { ORDER_STATUS_LABEL } from "@/lib/validation/order";

const POLL_MS = 5_000;
const STEPS = ["NEW", "PREPARING", "READY", "COMPLETED"] as const;
const HINT = {
  NEW: "Кофейня получила заказ и скоро начнёт готовить.",
  PREPARING: "Бариста уже готовит ваш заказ.",
  READY: "Заказ готов! Назовите код на кассе.",
  COMPLETED: "Заказ выдан. Приятного аппетита!",
  CANCELLED: "Заказ отменён кофейней. Деньги не списывались — оплата при получении.",
};

export function OrderStatus() {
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
        const err = apiError(e);
        setError(err.message);
        if (err.code === "NOT_FOUND") return;
      }
      timer = setTimeout(load, POLL_MS);
    }
    void load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [id]);

  if (!order) {
    return error ? (
      <div className="rounded-[28px] bg-white p-8 text-center">
        <p className="font-semibold">{error}</p>
        <Link href="/profile" className="mt-4 inline-block font-bold text-primary">К моим заказам</Link>
      </div>
    ) : (
      <div className="h-96 animate-pulse rounded-[28px] bg-white" />
    );
  }

  const cancelled = order.status === "CANCELLED";
  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <div className="flex flex-col gap-4">
      <section className={`rounded-[28px] p-8 text-center text-white ${cancelled ? "bg-ink" : order.status === "READY" ? "bg-success" : "bg-primary"}`}>
        <p className="text-sm font-semibold opacity-75">Заказ №{order.number} · код получения</p>
        <p className="mt-2 text-7xl font-extrabold tracking-[8px]">{order.pickupCode}</p>
        <p className="mt-4 text-lg font-bold">{ORDER_STATUS_LABEL[order.status]}</p>
        <p className="mt-1 text-sm opacity-80">{HINT[order.status]}</p>
      </section>

      {!cancelled && (
        <ol className="grid grid-cols-4 gap-2 rounded-[28px] bg-white p-5" aria-label="Этапы заказа">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col items-center gap-2 text-center">
              <span className={`flex size-9 items-center justify-center rounded-full text-sm font-bold ${i <= stepIndex ? "bg-primary text-white" : "bg-mist text-faint"}`}>
                {i < stepIndex ? "✓" : i + 1}
              </span>
              <span className={`text-xs font-semibold ${i <= stepIndex ? "text-ink" : "text-faint"}`}>{ORDER_STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <section className="flex flex-col gap-3 rounded-[28px] bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold">{order.shop.name}</p>
            <p className="text-sm text-muted">{order.shop.address}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <ul className="flex flex-col gap-2 border-t border-line pt-3">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 text-sm">
              <span>
                <b>{i.quantity} × {i.productName}</b>
                <span className="block text-muted">{[i.sizeLabel, ...i.options.map((o) => o.name)].join(" · ")}</span>
              </span>
              <span className="font-semibold whitespace-nowrap">{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        {order.comment && <p className="rounded-[14px] bg-mist px-4 py-3 text-sm">💬 {order.comment}</p>}
        <div className="flex justify-between border-t border-line pt-3 text-lg font-extrabold">
          <span>Итого · при получении</span><span>{formatPrice(order.total)}</span>
        </div>
      </section>
      {error && <p className="text-center text-sm text-danger">{error} — пробуем снова…</p>}
      <Link href="/#menu" className="text-center font-bold text-primary">Вернуться в меню</Link>
    </div>
  );
}
