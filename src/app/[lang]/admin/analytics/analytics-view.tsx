"use client";

import { ArrowDownRightIcon, ArrowUpRightIcon, BanIcon, ReceiptIcon, ShoppingBagIcon, UsersIcon, WalletIcon, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { BarChart, RankBars, Segmented } from "@/components/admin/charts";
import { Empty, PageHead, SelectField, Skeleton } from "@/components/admin/ui";
import { useI18n } from "@/i18n/client";
import { delta, type Analytics, type AnalyticsPeriod } from "@/lib/admin/analytics-core";
import type { AdminShop } from "@/lib/admin/orders";
import { useMoney } from "@/lib/currency/use-money";
import { localName } from "@/lib/menu/localize";
import { apiError, http } from "@/lib/http";
import { cn } from "@/lib/utils";

type Payload = { shops: AdminShop[]; shopId: string | null; analytics: Analytics };
const ALL = "all";

export function AnalyticsView() {
  const { d, t, intl, locale } = useI18n();
  const a = d.admin.analytics;
  const { money } = useMoney();
  const [days, setDays] = useState<AnalyticsPeriod>(7);
  const [shop, setShop] = useState(ALL);
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"chart" | "table">("chart");
  const req = useRef(0);

  useEffect(() => {
    const id = ++req.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- индикатор загрузки при смене фильтра
    setLoading(true);
    http
      .get<Payload>("/admin/analytics", { params: { days, ...(shop !== ALL && { shopId: shop }) } })
      .then(({ data: p }) => id === req.current && setData(p))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message))
      .finally(() => id === req.current && setLoading(false));
  }, [days, shop, d.errors.NETWORK]);

  const filters = (
    <>
      {data && data.shops.length > 1 && (
        <SelectField
          className="w-60"
          value={shop}
          onChange={setShop}
          options={[{ value: ALL, label: d.admin.common.allShops }, ...data.shops.map((s) => ({ value: s.id, label: s.name }))]}
        />
      )}
      <Segmented
        ariaLabel={a.title}
        value={String(days) as "7" | "30" | "90"}
        onChange={(v) => setDays(Number(v) as AnalyticsPeriod)}
        options={[
          { value: "7", label: a.period.d7 },
          { value: "30", label: a.period.d30 },
          { value: "90", label: a.period.d90 },
        ]}
      />
    </>
  );

  if (!data) {
    return (
      <>
        <PageHead title={a.title} subtitle={a.subtitle}>{filters}</PageHead>
        <Skeleton className="h-28" />
        <Skeleton className="h-80" />
      </>
    );
  }

  const an = data.analytics;
  const day = new Intl.DateTimeFormat(intl, { day: "numeric", month: "short" });
  const weekday = new Intl.DateTimeFormat(intl, { weekday: "short", day: "numeric", month: "long" });
  const parseDay = (s: string) => {
    const [y, m, dd] = s.split("-").map(Number);
    return new Date(y, m - 1, dd);
  };
  const pct = (v: number) => new Intl.NumberFormat(intl, { style: "percent", maximumFractionDigits: 1 }).format(v);
  const signed = (v: number) => new Intl.NumberFormat(intl, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(v);
  const showShops = data.shops.length > 1 && shop === ALL && an.byShop.length > 1;

  const kpis: { icon: LucideIcon; label: string; value: string; now: number; before: number; invert?: boolean; sub?: string }[] = [
    { icon: WalletIcon, label: a.kpi.revenue, value: money(an.totals.revenue), now: an.totals.revenue, before: an.previous.revenue },
    { icon: ShoppingBagIcon, label: a.kpi.orders, value: String(an.totals.orders), now: an.totals.orders, before: an.previous.orders },
    { icon: ReceiptIcon, label: a.kpi.avgCheck, value: money(an.totals.avgCheck), now: an.totals.avgCheck, before: an.previous.avgCheck },
    { icon: UsersIcon, label: a.kpi.customers, value: String(an.totals.customers), now: an.totals.customers, before: an.previous.customers },
    {
      icon: BanIcon,
      label: a.kpi.cancelRate,
      value: pct(an.totals.cancelRate),
      now: an.totals.cancelRate,
      before: an.previous.cancelRate,
      invert: true,
      sub: t(a.cancelled, { count: an.totals.cancelled }),
    },
  ];

  return (
    <>
      <PageHead title={a.title} subtitle={a.subtitle}>{filters}</PageHead>

      <div className={cn("grid grid-cols-2 gap-3 transition-opacity md:grid-cols-3 xl:grid-cols-5", loading && "opacity-60")}>
        {kpis.map((k) => {
          const dlt = delta(k.now, k.before);
          const good = dlt !== null && (k.invert ? dlt < 0 : dlt > 0);
          const Arrow = dlt !== null && dlt < 0 ? ArrowDownRightIcon : ArrowUpRightIcon;
          return (
            <div key={k.label} className="relative overflow-hidden rounded-[20px] bg-card px-5 py-4 winter:ring-1 winter:ring-[#bfd3ff]/60">
              <k.icon aria-hidden className="absolute top-4 right-4 size-4 text-faint" />
              <b className="block text-[24px] font-extrabold tabular-nums">{k.value}</b>
              <small className="text-[13px] text-muted-foreground">{k.label}</small>
              <p className="mt-2 text-xs">
                {dlt === null ? (
                  <span className="text-faint">{k.sub ?? a.noPrev}</span>
                ) : (
                  <span className={cn("inline-flex items-center gap-0.5 font-semibold", dlt === 0 ? "text-muted-foreground" : good ? "text-success" : "text-danger")}>
                    <Arrow className="size-3.5" aria-hidden />
                    {t(a.vsPrev, { value: signed(dlt) })}
                  </span>
                )}
              </p>
            </div>
          );
        })}
      </div>

      {an.totals.orders === 0 && an.totals.cancelled === 0 ? (
        <Empty>{a.empty}</Empty>
      ) : (
        <>
          <section className={cn("flex flex-col gap-4 rounded-[24px] bg-card p-5 transition-opacity sm:p-6", loading && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{a.dailyTitle}</h2>
                <p className="text-sm text-muted-foreground">{a.dailyHint}</p>
              </div>
              <Segmented
                ariaLabel={a.dailyTitle}
                value={view}
                onChange={setView}
                options={[{ value: "chart", label: a.chart }, { value: "table", label: a.table }]}
              />
            </div>
            {view === "chart" ? (
              <BarChart
                ariaLabel={a.dailyTitle}
                format={money}
                bars={an.daily.map((x) => ({
                  key: x.date,
                  label: day.format(parseDay(x.date)),
                  value: x.revenue,
                  tip: [weekday.format(parseDay(x.date)), money(x.revenue), t(a.ordersCount, { count: x.orders })],
                }))}
              />
            ) : (
              <div className="max-h-[320px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                      <th className="py-2.5 pr-3">{a.columns.date}</th>
                      <th className="px-3 py-2.5 text-right">{a.columns.orders}</th>
                      <th className="py-2.5 pl-3 text-right">{a.columns.revenue}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...an.daily].reverse().map((x) => (
                      <tr key={x.date} className="border-b border-border last:border-0">
                        <td className="py-2 pr-3">{weekday.format(parseDay(x.date))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{x.orders}</td>
                        <td className="py-2 pl-3 text-right font-semibold tabular-nums">{money(x.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className={cn("grid gap-5 transition-opacity lg:grid-cols-2", loading && "opacity-60")}>
            <section className="flex flex-col gap-4 rounded-[24px] bg-card p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-extrabold">{a.hourlyTitle}</h2>
                <p className="text-sm text-muted-foreground">{a.hourlyHint}</p>
              </div>
              <BarChart
                ariaLabel={a.hourlyTitle}
                height={180}
                labelEvery={3}
                format={(v) => String(v)}
                bars={an.hourly.map((h) => ({
                  key: String(h.hour),
                  label: String(h.hour).padStart(2, "0"),
                  value: h.orders,
                  tip: [`${String(h.hour).padStart(2, "0")}:00–${String((h.hour + 1) % 24).padStart(2, "0")}:00`, t(a.ordersCount, { count: h.orders })],
                }))}
              />
            </section>

            <section className="flex flex-col gap-4 rounded-[24px] bg-card p-5 sm:p-6">
              <h2 className="text-lg font-extrabold">{a.topTitle}</h2>
              {an.topProducts.length === 0 ? (
                <p className="text-sm text-muted-foreground">{a.empty}</p>
              ) : (
                <RankBars
                  rows={an.topProducts.map((p) => ({
                    key: p.name,
                    label: localName(p, locale),
                    value: p.quantity,
                    display: t(a.sold, { count: p.quantity }),
                    sub: money(p.revenue),
                  }))}
                />
              )}
            </section>
          </div>

          {showShops && (
            <section className={cn("flex flex-col gap-4 rounded-[24px] bg-card p-5 transition-opacity sm:p-6", loading && "opacity-60")}>
              <h2 className="text-lg font-extrabold">{a.byShopTitle}</h2>
              <RankBars
                rows={an.byShop.map((s) => ({
                  key: s.shopId,
                  label: s.name,
                  value: s.revenue,
                  display: money(s.revenue),
                  sub: t(a.ordersCount, { count: s.orders }),
                }))}
              />
            </section>
          )}
        </>
      )}
    </>
  );
}
