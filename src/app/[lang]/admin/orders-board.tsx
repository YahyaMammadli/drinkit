"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePendingByShop } from "@/components/admin/order-alerts";
import { ConfirmDialog, Empty, PageHead, SelectField, Skeleton } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { AdminOrderView, AdminShop, BoardStats } from "@/lib/admin/orders";
import { useMoney } from "@/lib/currency/use-money";
import { apiError, http } from "@/lib/http";
import { cardLabel } from "@/lib/payments/card";
import { cn } from "@/lib/utils";
import type { OrderStatusValue } from "@/lib/validation/order";
import { itemName } from "@/lib/menu/localize";

type Board = { shops: AdminShop[]; shopId: string | null; orders: AdminOrderView[]; stats: BoardStats };

const POLL_MS = 5_000;

/** Следующий шаг для основной кнопки карточки. */
const NEXT: Partial<Record<OrderStatusValue, OrderStatusValue>> = { NEW: "PREPARING", PREPARING: "READY", READY: "COMPLETED" };
const ACTIVE: OrderStatusValue[] = ["NEW", "PREPARING", "READY"];
type Column = "NEW" | "PREPARING" | "READY" | "DONE";
const COLUMNS: Column[] = ["NEW", "PREPARING", "READY", "DONE"];

const columnTone: Record<Column, string> = {
  NEW: "bg-primary",
  PREPARING: "bg-orange",
  READY: "bg-success",
  DONE: "bg-faint",
};

export function OrdersBoard() {
  const { d, t } = useI18n();
  const o = d.admin.orders;
  const { money } = useMoney();
  const pendingByShop = usePendingByShop();
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [shopId, setShopId] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<AdminOrderView | null>(null);
  // Ответ опроса для старой кофейни не должен перетирать доску после переключения
  const shopRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      const wanted = shopRef.current;
      const { data } = await http.get<Board>("/admin/orders", { params: wanted ? { shopId: wanted } : {} });
      if (wanted !== shopRef.current) return;
      setBoard(data);
      setNow(Date.now());
      setFailed(false);
    } catch (e) {
      setFailed(true);
      if (apiError(e).code !== "NETWORK") toast.error(apiError(e).message);
    }
  }, []);

  useEffect(() => {
    shopRef.current = shopId;
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [shopId, load]);

  async function move(order: AdminOrderView, status: OrderStatusValue) {
    setBusy(order.id);
    try {
      const { data } = await http.patch<{ order: AdminOrderView }>(`/admin/orders/${order.id}`, { status });
      setBoard((b) => b && { ...b, orders: b.orders.map((x) => (x.id === order.id ? data.order : x)) });
      toast.success(t(o.moved, { number: order.number, status: d.order.status[status] }));
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
      void load();
    } finally {
      setBusy(null);
    }
  }

  if (!board) {
    return (
      <>
        <PageHead title={o.title} subtitle={o.subtitle} />
        {failed ? (
          <Empty>
            {d.errors.NETWORK} <Button variant="link" onClick={() => void load()}>{d.admin.common.retry}</Button>
          </Empty>
        ) : (
          <Skeleton className="h-[480px]" />
        )}
      </>
    );
  }

  if (!board.shopId) {
    return (
      <>
        <PageHead title={o.title} />
        <Empty>{d.admin.noShop}</Empty>
      </>
    );
  }

  // Кофейни с новыми заказами — первыми и с числом: счётчик в меню считает все кофейни сразу
  const shopOptions = board.shops
    .map((s) => ({ s, n: pendingByShop[s.id] ?? 0 }))
    .sort((a, b) => b.n - a.n)
    .map(({ s, n }) => ({ value: s.id, label: n ? t(o.shopPending, { name: s.name, count: n }) : s.name }));

  const byColumn = (c: Column) =>
    board.orders.filter((x) => (c === "DONE" ? !ACTIVE.includes(x.status) : x.status === c));

  return (
    <>
      <PageHead title={o.title} subtitle={o.subtitle}>
        {board.shops.length > 1 ? (
          <SelectField
            className="w-64"
            value={board.shopId}
            onChange={setShopId}
            placeholder={o.shop}
            options={shopOptions}
          />
        ) : (
          <span className="rounded-full bg-card px-4 py-2.5 text-sm">{board.shops[0]?.name}</span>
        )}
      </PageHead>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          [String(board.stats.count), o.stats.count],
          [money(board.stats.revenue), o.stats.revenue],
          [money(board.stats.avgCheck), o.stats.avgCheck],
        ].map(([value, label]) => (
          <div key={label} className="rounded-[20px] bg-card px-5 py-4">
            <b className="block text-[26px] font-extrabold">{value}</b>
            <small className="text-[13px] text-muted-foreground">{label}</small>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((c) => {
          const list = byColumn(c);
          return (
            <section key={c} aria-label={o.columns[c]} className="flex flex-col gap-3 rounded-[20px] bg-muted/60 p-3">
              <h2 className="flex items-center gap-2 px-1 text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                <span className={`size-2 rounded-full ${columnTone[c]}`} />
                {o.columns[c]} · {list.length}
              </h2>
              {list.length === 0 && <p className="px-1 py-6 text-center text-sm text-faint">{o.empty}</p>}
              {list.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  now={now}
                  busy={busy === order.id}
                  onMove={(s) => move(order, s)}
                  onCancel={() => setCancelling(order)}
                />
              ))}
            </section>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(cancelling)}
        onOpenChange={(v) => !v && setCancelling(null)}
        title={cancelling ? t(o.cancelConfirm, { number: cancelling.number }) : ""}
        text={o.cancelText}
        confirmLabel={o.actions.CANCELLED}
        cancelLabel={o.keep}
        onConfirm={() => (cancelling ? move(cancelling, "CANCELLED") : undefined)}
      />
    </>
  );
}

function OrderCard({
  order,
  now,
  busy,
  onMove,
  onCancel,
}: {
  order: AdminOrderView;
  now: number;
  busy: boolean;
  onMove: (s: OrderStatusValue) => void;
  onCancel: () => void;
}) {
  const { d, t, intl, locale } = useI18n();
  const o = d.admin.orders;
  const { format } = useMoney();
  const next = NEXT[order.status];
  const active = ACTIVE.includes(order.status);
  const minutes = Math.max(0, Math.floor((now - new Date(order.createdAt).getTime()) / 60_000));
  const time = new Intl.DateTimeFormat(intl, { timeStyle: "short" }).format(new Date(active ? order.createdAt : order.updatedAt));

  return (
    <article className={`flex flex-col gap-3 rounded-[16px] bg-card p-4 ${active ? "" : "opacity-75"}`}>
      <header className="flex items-baseline justify-between gap-2">
        <b className="text-[17px] font-extrabold">№{order.number}</b>
        <span className={`text-xs font-semibold ${active && minutes >= 10 ? "text-danger" : "text-muted-foreground"}`}>
          {active ? t(o.minutes, { n: minutes }) : time}
        </span>
      </header>

      <ul className="flex flex-col gap-1 text-sm">
        {order.items.map((i) => (
          <li key={i.id}>
            <span className="font-semibold">{itemName(i, locale)}</span> <span className="text-muted-foreground">{i.sizeLabel}</span>
            {i.quantity > 1 && <b> ×{i.quantity}</b>}
            {i.options.length > 0 && <span className="block text-xs text-muted-foreground">{i.options.map((x) => x.name).join(", ")}</span>}
          </li>
        ))}
      </ul>
      {order.comment && <p className="rounded-[10px] bg-peach px-3 py-2 text-xs text-peach-ink">{order.comment}</p>}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="truncate">
          {order.customer.name} · {t(o.code, { code: order.pickupCode })}
        </span>
        <b className="shrink-0 text-ink">{format(order.amount, order.currency)}</b>
      </div>
      {order.payment.method === "CARD" && (
        <p className={cn("w-fit rounded-full px-2.5 py-1 text-xs font-semibold", order.payment.status === "REFUNDED" ? "bg-muted text-muted-foreground" : "bg-lime text-coal")}>
          {t(order.payment.status === "REFUNDED" ? o.refunded : o.paidCard, { card: cardLabel(order.payment.cardBrand, order.payment.cardLast4) })}
        </p>
      )}

      {active ? (
        <div className="flex gap-2">
          {next && (
            <Button size="sm" variant={next === "COMPLETED" ? "dark" : "default"} className="flex-1" loading={busy} onClick={() => onMove(next)}>
              {o.actions[next as keyof typeof o.actions]}
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel} className="text-danger">
            {o.actions.CANCELLED}
          </Button>
        </div>
      ) : (
        <span className={`self-start rounded-full px-2.5 py-1 text-[11px] font-bold ${order.status === "CANCELLED" ? "bg-pink text-danger" : "bg-success-soft text-success"}`}>
          {d.order.status[order.status]}
        </span>
      )}
    </article>
  );
}
