"use client";

import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, RotateCcwIcon, SearchIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Empty, PageHead, SelectField, Skeleton, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import type { HistoryOrder } from "@/lib/admin/insights";
import type { AdminShop } from "@/lib/admin/orders";
import { convertRub } from "@/lib/currency/convert";
import { useMoney } from "@/lib/currency/use-money";
import type { OrderView } from "@/lib/orders/types";
import { apiError, http } from "@/lib/http";
import { cn } from "@/lib/utils";
import { ORDER_STATUSES, type OrderStatusValue } from "@/lib/validation/order";
import { itemName } from "@/lib/menu/localize";

type Payload = {
  shops: AdminShop[];
  shopId: string | null;
  orders: HistoryOrder[];
  total: number;
  revenue: number;
  page: number;
  pageSize: number;
};
type Filters = { shopId: string; status: string; from: string; to: string; q: string };

const ALL = "all";
const EMPTY: Filters = { shopId: ALL, status: ALL, from: "", to: "", q: "" };

export const statusTone: Record<OrderStatusValue, string> = {
  NEW: "bg-ice text-link",
  PREPARING: "bg-peach text-peach-ink",
  READY: "bg-success-soft text-success",
  COMPLETED: "bg-mist text-muted-foreground",
  CANCELLED: "bg-pink text-danger",
};

/** Параметры запроса: «все» и пустые поля не отправляем. */
function toParams(f: Filters, page?: number) {
  const p = new URLSearchParams();
  if (f.shopId !== ALL) p.set("shopId", f.shopId);
  if (f.status !== ALL) p.set("status", f.status);
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  if (f.q.trim()) p.set("q", f.q.trim());
  if (page && page > 1) p.set("page", String(page));
  return p;
}

export function HistoryView() {
  const { d, t, intl, locale } = useI18n();
  const h = d.admin.history;
  const { money, format } = useMoney();
  const [filters, setFilters] = useState<Filters>(EMPTY);
  // Поиск применяем с задержкой, остальные фильтры — сразу
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<HistoryOrder | null>(null);
  const req = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((f) => (f.q === query ? f : { ...f, q: query }));
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const id = ++req.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- индикатор загрузки при смене фильтра
    setLoading(true);
    http
      .get<Payload>(`/admin/orders/history?${toParams(filters, page)}`)
      .then(({ data: p }) => id === req.current && setData(p))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message))
      .finally(() => id === req.current && setLoading(false));
  }, [filters, page, d.errors.NETWORK]);

  const set = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const dirty = JSON.stringify({ ...filters, q: query }) !== JSON.stringify(EMPTY);
  const dt = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short" });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const statusOptions = [{ value: ALL, label: h.allStatuses }, ...ORDER_STATUSES.map((s) => ({ value: s, label: d.order.status[s] }))];

  return (
    <>
      <PageHead title={h.title} subtitle={h.subtitle}>
        <Button asChild variant="secondary" size="sm">
          <a href={`/api/admin/orders/export?${toParams(filters)}`} download>
            <DownloadIcon /> {h.export}
          </a>
        </Button>
      </PageHead>

      <div className="grid items-end gap-3 rounded-[20px] bg-card p-4 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_160px_160px_auto]">
        <label className="relative flex min-w-0 flex-col">
          <span className="sr-only">{h.search}</span>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={h.search}
            className="h-11 w-full rounded-[12px] border-[1.5px] border-transparent bg-muted pr-3.5 pl-10 text-sm outline-none placeholder:text-faint focus:border-primary focus:bg-surface"
          />
        </label>
        {data && data.shops.length > 1 ? (
          <SelectField
            value={filters.shopId}
            onChange={(v) => set({ shopId: v })}
            options={[{ value: ALL, label: d.admin.common.allShops }, ...data.shops.map((s) => ({ value: s.id, label: s.name }))]}
          />
        ) : (
          <span className="hidden xl:block" />
        )}
        <SelectField value={filters.status} onChange={(v) => set({ status: v })} placeholder={h.status} options={statusOptions} />
        <TextField label={h.from} type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => set({ from: e.target.value })} />
        <TextField label={h.to} type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => set({ to: e.target.value })} />
        <Button
          variant="ghost"
          size="sm"
          disabled={!dirty}
          className="h-11"
          onClick={() => {
            setQuery("");
            setFilters(EMPTY);
            setPage(1);
          }}
        >
          <RotateCcwIcon /> {h.reset}
        </Button>
      </div>

      {!data ? (
        <Skeleton className="h-96" />
      ) : data.orders.length === 0 ? (
        <Empty>{h.empty}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t(h.found, { count: data.total, revenue: money(data.revenue) })}
          </p>
          <div className={cn("overflow-x-auto rounded-[20px] bg-card transition-opacity", loading && "opacity-60")}>
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                  <th className="px-5 py-3.5">{h.columns.number}</th>
                  <th className="px-3 py-3.5">{h.columns.date}</th>
                  {data.shops.length > 1 && <th className="px-3 py-3.5">{h.columns.shop}</th>}
                  <th className="px-3 py-3.5">{h.columns.customer}</th>
                  <th className="px-3 py-3.5">{h.columns.items}</th>
                  <th className="px-3 py-3.5">{h.columns.status}</th>
                  <th className="px-5 py-3.5 text-right">{h.columns.total}</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr
                    key={o.id}
                    tabIndex={0}
                    onClick={() => setOpen(o)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(o))}
                    className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                  >
                    <td className="px-5 py-3 font-extrabold">№{o.number}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{dt.format(new Date(o.createdAt))}</td>
                    {data.shops.length > 1 && <td className="px-3 py-3">{o.shop.name}</td>}
                    <td className="max-w-[200px] px-3 py-3">
                      <b className="block truncate font-semibold">{o.customer.name}</b>
                      <small className="block truncate text-xs text-muted-foreground">{o.customer.email}</small>
                    </td>
                    <td className="max-w-[260px] truncate px-3 py-3 text-muted-foreground">
                      {o.items.map((i) => `${itemName(i, locale)}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ")}
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap", statusTone[o.status])}>{d.order.status[o.status]}</span>
                    </td>
                    <td className={cn("px-5 py-3 text-right font-bold tabular-nums", o.status === "CANCELLED" && "text-faint line-through")}>{format(o.amount, o.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label={h.title}>
              <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeftIcon /> {d.admin.common.prev}
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">{t(d.admin.common.pageOf, { page, pages })}</span>
              <Button variant="secondary" size="sm" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
                {d.admin.common.next} <ChevronRightIcon />
              </Button>
            </nav>
          )}
        </>
      )}

      <OrderDialog order={open} onClose={() => setOpen(null)} showShop={(data?.shops.length ?? 0) > 1} />
    </>
  );
}

/** Подробности заказа: гость с контактами, состав с опциями, комментарий и время. */
export function OrderDialog({ order, onClose, showShop = true }: { order: (OrderView & { customer?: HistoryOrder["customer"] }) | null; onClose: () => void; showShop?: boolean }) {
  const { d, t, intl, locale } = useI18n();
  const h = d.admin.history;
  const { format } = useMoney();
  const dt = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short" });
  return (
    <Dialog open={Boolean(order)} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] p-6 sm:max-w-lg">
        {order && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-3 text-xl font-extrabold">
                {t(h.details.title, { number: order.number })}
                <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", statusTone[order.status])}>{d.order.status[order.status]}</span>
              </DialogTitle>
            </DialogHeader>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {order.customer && (
                <>
                  <dt className="text-muted-foreground">{h.details.customer}</dt>
                  <dd>
                    <b className="font-semibold">{order.customer.name}</b>
                    <span className="block text-muted-foreground">{order.customer.email}</span>
                    {order.customer.phone && <span className="block text-muted-foreground">{order.customer.phone}</span>}
                  </dd>
                </>
              )}
              {showShop && (
                <>
                  <dt className="text-muted-foreground">{h.details.shop}</dt>
                  <dd>{order.shop.name}</dd>
                </>
              )}
              <dt className="text-muted-foreground">{h.details.code}</dt>
              <dd className="font-bold tracking-[1px]">{order.pickupCode}</dd>
              <dt className="text-muted-foreground">{h.details.created}</dt>
              <dd>{dt.format(new Date(order.createdAt))}</dd>
              {order.updatedAt !== order.createdAt && (
                <>
                  <dt className="text-muted-foreground">{h.details.updated}</dt>
                  <dd>{dt.format(new Date(order.updatedAt))}</dd>
                </>
              )}
            </dl>
            <div>
              <p className="mb-2 text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{h.details.items}</p>
              <ul className="flex flex-col divide-y divide-border rounded-[14px] bg-muted/60 px-4">
                {order.items.map((i) => (
                  <li key={i.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                    <span>
                      <b className="font-semibold">{itemName(i, locale)}</b> <span className="text-muted-foreground">{i.sizeLabel}</span>
                      {i.quantity > 1 && <b> ×{i.quantity}</b>}
                      {i.options.length > 0 && <span className="block text-xs text-muted-foreground">{i.options.map((x) => x.name).join(", ")}</span>}
                    </span>
                    <span className="shrink-0 tabular-nums">{format(convertRub(i.unitPrice * i.quantity, order.rate, order.currency), order.currency)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {order.comment && (
              <p className="rounded-[12px] bg-peach px-3.5 py-2.5 text-sm text-peach-ink">
                <b className="mr-1">{h.details.comment}:</b>
                {order.comment}
              </p>
            )}
            <p className="flex items-baseline justify-between text-base">
              <span className="text-muted-foreground">{h.details.total}</span>
              <b className="text-xl font-extrabold tabular-nums">{format(order.amount, order.currency)}</b>
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
