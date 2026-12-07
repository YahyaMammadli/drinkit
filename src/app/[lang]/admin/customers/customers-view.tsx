"use client";

import { BanIcon, ChevronLeftIcon, ChevronRightIcon, MailCheckIcon, MailWarningIcon, SearchIcon, ShieldCheckIcon, UnlockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Segmented } from "@/components/admin/charts";
import { ConfirmDialog, Empty, PageHead, Skeleton } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import type { CustomerDetail, CustomerFilter, CustomerRow } from "@/lib/admin/customers";
import { useMoney } from "@/lib/currency/use-money";
import { apiError, http } from "@/lib/http";
import type { OrderView } from "@/lib/orders/types";
import { cn } from "@/lib/utils";
import { OrderDialog, statusTone } from "../history/history-view";

type Payload = { customers: CustomerRow[]; total: number; blocked: number; page: number; pageSize: number };

export function CustomersView() {
  const { d, t, intl } = useI18n();
  const c = d.admin.customers;
  const { money } = useMoney();
  const [filter, setFilter] = useState<CustomerFilter>("all");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [blocking, setBlocking] = useState<CustomerRow | null>(null);
  const [reload, setReload] = useState(0);
  const req = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const id = ++req.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- индикатор загрузки при смене фильтра
    setLoading(true);
    http
      .get<Payload>("/admin/customers", { params: { filter, page, ...(q && { q }) } })
      .then(({ data: p }) => id === req.current && setData(p))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message))
      .finally(() => id === req.current && setLoading(false));
  }, [filter, q, page, reload, d.errors.NETWORK]);

  async function setBlocked(row: { id: string; name: string }, blocked: boolean) {
    try {
      await http.patch(`/admin/customers/${row.id}`, { blocked });
      toast.success(t(blocked ? c.blockedToast : c.unblockedToast, { name: row.name }));
      setReload((n) => n + 1);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
      throw e;
    }
  }

  const date = new Intl.DateTimeFormat(intl, { dateStyle: "medium" });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHead title={c.title} subtitle={c.subtitle}>
        {data && <span className="text-sm text-muted-foreground">{t(c.total, { count: data.total, blocked: data.blocked })}</span>}
      </PageHead>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[240px] flex-1">
          <span className="sr-only">{c.search}</span>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={c.search}
            className="h-11 w-full rounded-[12px] border-[1.5px] border-transparent bg-card pr-3.5 pl-10 text-sm outline-none placeholder:text-faint focus:border-primary"
          />
        </label>
        <Segmented
          ariaLabel={c.title}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
          options={(["all", "blocked", "unverified", "staff"] as const).map((v) => ({ value: v, label: c.filters[v] }))}
        />
      </div>

      {!data ? (
        <Skeleton className="h-96" />
      ) : data.customers.length === 0 ? (
        <Empty>{d.admin.common.empty}</Empty>
      ) : (
        <>
          <div className={cn("overflow-x-auto rounded-[20px] bg-card transition-opacity", loading && "opacity-60")}>
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                  <th className="px-5 py-3.5">{c.columns.customer}</th>
                  <th className="px-3 py-3.5 text-right">{c.columns.orders}</th>
                  <th className="px-3 py-3.5 text-right">{c.columns.spent}</th>
                  <th className="px-3 py-3.5">{c.columns.lastOrder}</th>
                  <th className="px-3 py-3.5">{c.columns.registered}</th>
                  <th className="px-3 py-3.5">{c.columns.status}</th>
                  <th className="px-5 py-3.5"><span className="sr-only">{d.admin.common.actions}</span></th>
                </tr>
              </thead>
              <tbody>
                {data.customers.map((u) => (
                  <tr key={u.id} className={cn("border-b border-border last:border-0", u.blockedAt && "bg-danger-soft/40")}>
                    <td className="px-5 py-3">
                      <button type="button" onClick={() => setOpenId(u.id)} className="flex items-center gap-3 text-left hover:opacity-80">
                        <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-ice font-bold text-link">{u.name.slice(0, 1).toUpperCase()}</span>
                        <span className="min-w-0">
                          <b className="flex items-center gap-1.5 truncate">
                            {u.name}
                            {u.role !== "USER" && <span className="rounded-full bg-coal px-2 py-0.5 text-[10px] font-extrabold text-lime">{d.admin.roles[u.role]}</span>}
                          </b>
                          <small className="flex items-center gap-1 text-xs text-muted-foreground">
                            {u.verified ? <MailCheckIcon className="size-3 text-success" aria-label={c.verified} /> : <MailWarningIcon className="size-3 text-orange" aria-label={c.unverified} />}
                            {u.email}
                          </small>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{u.orders}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{money(u.spent)}</td>
                    <td className="px-3 py-3 text-muted-foreground">{u.lastOrderAt ? date.format(new Date(u.lastOrderAt)) : c.never}</td>
                    <td className="px-3 py-3 text-muted-foreground">{date.format(new Date(u.createdAt))}</td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", u.blockedAt ? "bg-pink text-danger" : "bg-success-soft text-success")}>
                        {u.blockedAt ? c.blocked : c.active}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <BlockButton row={u} onBlock={() => setBlocking(u)} onUnblock={() => setBlocked(u, false).catch(() => {})} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label={c.title}>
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

      <CustomerDialog id={openId} reload={reload} onClose={() => setOpenId(null)} onBlock={(u) => setBlocking(u)} onUnblock={(u) => setBlocked(u, false).catch(() => {})} />

      <ConfirmDialog
        open={Boolean(blocking)}
        onOpenChange={(v) => !v && setBlocking(null)}
        title={blocking ? t(c.blockConfirm, { name: blocking.name }) : ""}
        text={c.blockText}
        confirmLabel={c.block}
        onConfirm={() => (blocking ? setBlocked(blocking, true) : undefined)}
      />
    </>
  );
}

function BlockButton({ row, onBlock, onUnblock }: { row: CustomerRow; onBlock: () => void; onUnblock: () => void }) {
  const { d } = useI18n();
  const c = d.admin.customers;
  if (row.role !== "USER") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-faint" title={c.staffHint}>
        <ShieldCheckIcon className="size-3.5" /> {c.staffHint}
      </span>
    );
  }
  return row.blockedAt ? (
    <Button variant="secondary" size="sm" onClick={onUnblock}>
      <UnlockIcon /> {c.unblock}
    </Button>
  ) : (
    <Button variant="ghost" size="sm" className="text-danger" onClick={onBlock}>
      <BanIcon /> {c.block}
    </Button>
  );
}

/** Карточка клиента: показатели, контакты и последние заказы (клик — подробности заказа). */
function CustomerDialog({
  id,
  reload,
  onClose,
  onBlock,
  onUnblock,
}: {
  id: string | null;
  reload: number;
  onClose: () => void;
  onBlock: (u: CustomerRow) => void;
  onUnblock: (u: CustomerRow) => void;
}) {
  const { d, intl } = useI18n();
  const c = d.admin.customers;
  const a = d.admin.analytics;
  const { money, format } = useMoney();
  const [data, setData] = useState<CustomerDetail | null>(null);
  const [order, setOrder] = useState<OrderView | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    http
      .get<{ customer: CustomerDetail }>(`/admin/customers/${id}`)
      .then(({ data: p }) => alive && setData(p.customer))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [id, reload, d.errors.NETWORK]);

  const shown = id && data?.id === id ? data : null;
  const dt = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <Dialog open={Boolean(id)} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] p-6 sm:max-w-xl">
          {!shown ? (
            <>
              <DialogTitle className="sr-only">{c.open}</DialogTitle>
              <Skeleton className="h-64" />
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 text-xl font-extrabold">
                  {shown.name}
                  <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", shown.blockedAt ? "bg-pink text-danger" : "bg-success-soft text-success")}>
                    {shown.blockedAt ? c.blocked : c.active}
                  </span>
                </DialogTitle>
                <DialogDescription>
                  {shown.email} · {shown.verified ? c.verified : c.unverified}
                  {shown.phone && <> · {c.phone}: {shown.phone}</>}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  [String(shown.orders), c.columns.orders],
                  [money(shown.spent), c.columns.spent],
                  [shown.orders ? money(Math.round(shown.spent / shown.orders)) : c.never, a.kpi.avgCheck],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-[14px] bg-muted/70 px-3.5 py-3">
                    <b className="block text-lg font-extrabold tabular-nums">{v}</b>
                    <small className="text-xs text-muted-foreground">{l}</small>
                  </div>
                ))}
              </div>
              <div>
                <p className="mb-2 text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{c.recentOrders}</p>
                {shown.recentOrders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{c.noOrders}</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border rounded-[14px] bg-muted/60">
                    {shown.recentOrders.map((o) => (
                      <li key={o.id}>
                        <button type="button" onClick={() => setOrder(o)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted">
                          <span className="min-w-0">
                            <b className="font-extrabold">№{o.number}</b>{" "}
                            <span className="text-muted-foreground">{dt.format(new Date(o.createdAt))} · {o.shop.name}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", statusTone[o.status])}>{d.order.status[o.status]}</span>
                            <b className="tabular-nums">{format(o.amount, o.currency)}</b>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex justify-end">
                <BlockButton row={shown} onBlock={() => onBlock(shown)} onUnblock={() => onUnblock(shown)} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <OrderDialog order={order} onClose={() => setOrder(null)} />
    </>
  );
}
