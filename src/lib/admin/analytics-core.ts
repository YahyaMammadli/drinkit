/** Чистые расчёты аналитики: без базы, чтобы их можно было проверять юнит-тестами. */

export const ANALYTICS_PERIODS = [7, 30, 90] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

export type AnalyticsOrder = {
  createdAt: Date;
  total: number;
  status: string;
  userId: string;
  shopId: string;
  /** nameEn / nameAz — переводы от позиции (нет — показываем русское productName) */
  items: { productName: string; nameEn?: string; nameAz?: string; unitPrice: number; quantity: number }[];
};

export type Totals = {
  orders: number;
  revenue: number;
  avgCheck: number;
  cancelled: number;
  /** Доля отменённых от всех заказов периода, 0..1 */
  cancelRate: number;
  customers: number;
};

export type Analytics = {
  days: AnalyticsPeriod;
  from: string;
  totals: Totals;
  /** Те же показатели за предыдущий период такой же длины — для сравнения */
  previous: Totals;
  daily: { date: string; orders: number; revenue: number }[];
  hourly: { hour: number; orders: number }[];
  topProducts: { name: string; nameEn: string; nameAz: string; quantity: number; revenue: number }[];
  byShop: { shopId: string; name: string; orders: number; revenue: number }[];
};

/** Начало дня по часам сервера. */
export function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Ключ дня YYYY-MM-DD по часам сервера (не UTC — иначе вечерние заказы уедут в завтра). */
export function dayKey(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Границы периода: последние `days` дней, включая сегодня, и столько же дней до них. */
export function periodRange(days: number, now = new Date()) {
  const from = startOfDay(now);
  from.setDate(from.getDate() - (days - 1));
  const prevFrom = new Date(from);
  prevFrom.setDate(prevFrom.getDate() - days);
  return { from, prevFrom };
}

export function totals(orders: AnalyticsOrder[]): Totals {
  const done = orders.filter((o) => o.status !== "CANCELLED");
  const revenue = done.reduce((s, o) => s + o.total, 0);
  return {
    orders: done.length,
    revenue,
    avgCheck: done.length ? Math.round(revenue / done.length) : 0,
    cancelled: orders.length - done.length,
    cancelRate: orders.length ? (orders.length - done.length) / orders.length : 0,
    customers: new Set(done.map((o) => o.userId)).size,
  };
}

/**
 * Сводка за период. Отменённые заказы в выручку, чек, графики и топ не входят —
 * только в счётчик отмен.
 */
export function buildAnalytics(
  current: AnalyticsOrder[],
  previous: AnalyticsOrder[],
  opts: { days: AnalyticsPeriod; from: Date; shops: { id: string; name: string }[]; topLimit?: number },
): Analytics {
  const done = current.filter((o) => o.status !== "CANCELLED");

  const daily = new Map<string, { orders: number; revenue: number }>();
  for (let i = 0; i < opts.days; i++) {
    const d = new Date(opts.from);
    d.setDate(d.getDate() + i);
    daily.set(dayKey(d), { orders: 0, revenue: 0 });
  }
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0 }));
  const products = new Map<string, { nameEn: string; nameAz: string; quantity: number; revenue: number }>();
  const shops = new Map(opts.shops.map((s) => [s.id, { shopId: s.id, name: s.name, orders: 0, revenue: 0 }]));

  for (const o of done) {
    const day = daily.get(dayKey(o.createdAt));
    if (day) {
      day.orders++;
      day.revenue += o.total;
    }
    hourly[o.createdAt.getHours()].orders++;
    for (const i of o.items) {
      const p = products.get(i.productName) ?? { nameEn: "", nameAz: "", quantity: 0, revenue: 0 };
      p.nameEn ||= i.nameEn ?? "";
      p.nameAz ||= i.nameAz ?? "";
      p.quantity += i.quantity;
      p.revenue += i.unitPrice * i.quantity;
      products.set(i.productName, p);
    }
    const shop = shops.get(o.shopId);
    if (shop) {
      shop.orders++;
      shop.revenue += o.total;
    }
  }

  return {
    days: opts.days,
    from: opts.from.toISOString(),
    totals: totals(current),
    previous: totals(previous),
    daily: [...daily].map(([date, v]) => ({ date, ...v })),
    hourly,
    topProducts: [...products]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue || a.name.localeCompare(b.name))
      .slice(0, opts.topLimit ?? 8),
    byShop: [...shops.values()].sort((a, b) => b.revenue - a.revenue || b.orders - a.orders || a.name.localeCompare(b.name)),
  };
}

/** Изменение к прошлому периоду в долях: null, если сравнивать не с чем. */
export function delta(now: number, before: number) {
  if (!before) return null;
  return (now - before) / before;
}
