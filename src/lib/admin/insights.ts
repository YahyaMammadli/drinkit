import "server-only";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import type { AccessPayload } from "@/lib/auth/tokens";
import { db } from "@/lib/db";
import { orderInclude, toOrderView } from "@/lib/orders/service";
import type { OrderView } from "@/lib/orders/types";
import { buildAnalytics, periodRange, type AnalyticsPeriod } from "./analytics-core";
import { staffShops, type AdminShop } from "./orders";

/**
 * Какие кофейни смотрит сотрудник. ADMIN — всегда свою (чужой shopId игнорируется),
 * SUPERADMIN — выбранную или все сразу (shopId: null).
 */
export async function resolveScope(auth: AccessPayload, wanted: string | null) {
  const shops = await staffShops(auth);
  if (auth.role !== "SUPERADMIN") {
    const own = shops[0];
    return { shops, shopId: own?.id ?? null, shopIds: own ? [own.id] : [] };
  }
  const picked = shops.find((s) => s.id === wanted);
  return { shops, shopId: picked?.id ?? null, shopIds: picked ? [picked.id] : shops.map((s) => s.id) };
}
export type Scope = Awaited<ReturnType<typeof resolveScope>>;

// ───────────── Аналитика ─────────────

const analyticsSelect = {
  createdAt: true,
  total: true,
  status: true,
  userId: true,
  shopId: true,
  items: { select: { productName: true, unitPrice: true, quantity: true, product: { select: { nameEn: true, nameAz: true } } } },
} satisfies Prisma.OrderSelect;

export async function getAnalytics(scope: Scope, days: AnalyticsPeriod) {
  const { from, prevFrom } = periodRange(days);
  const where = (gte: Date, lt?: Date): Prisma.OrderWhereInput => ({
    shopId: { in: scope.shopIds },
    createdAt: lt ? { gte, lt } : { gte },
  });
  const [current, previous] = await Promise.all([
    db.order.findMany({ where: where(from), select: analyticsSelect }),
    db.order.findMany({ where: where(prevFrom, from), select: analyticsSelect }),
  ]);
  const shops = scope.shops.filter((s) => scope.shopIds.includes(s.id));
  // переводы названия — от позиции; у удалённой позиции их нет, останется русское
  const flat = (rows: typeof current) =>
    rows.map((o) => ({ ...o, items: o.items.map(({ product, ...i }) => ({ ...i, nameEn: product?.nameEn, nameAz: product?.nameAz })) }));
  return buildAnalytics(flat(current), flat(previous), { days, from, shops });
}

// ───────────── История заказов ─────────────

export type HistoryFilter = {
  status?: OrderStatus;
  from?: Date;
  /** Включительно: весь день `to` */
  to?: Date;
  q?: string;
};

export type HistoryOrder = OrderView & {
  customer: { id: string; name: string; email: string; phone: string | null };
};

const historyInclude = {
  ...orderInclude,
  user: { select: { id: true, name: true, email: true, phone: true } },
} satisfies Prisma.OrderInclude;
type HistoryRow = Prisma.OrderGetPayload<{ include: typeof historyInclude }>;
const toHistory = (o: HistoryRow): HistoryOrder => ({ ...toOrderView(o), customer: o.user });

export function historyWhere(scope: Scope, f: HistoryFilter): Prisma.OrderWhereInput {
  const and: Prisma.OrderWhereInput[] = [{ shopId: { in: scope.shopIds } }];
  if (f.status) and.push({ status: f.status });
  if (f.from || f.to) {
    const end = f.to ? new Date(f.to) : undefined;
    end?.setDate(end.getDate() + 1);
    and.push({ createdAt: { ...(f.from && { gte: f.from }), ...(end && { lt: end }) } });
  }
  const q = f.q?.trim().replace(/^[№#]/, "");
  if (q) {
    const or: Prisma.OrderWhereInput[] = [
      { pickupCode: { equals: q, mode: "insensitive" } },
      { user: { email: { contains: q, mode: "insensitive" } } },
      { user: { name: { contains: q, mode: "insensitive" } } },
      { user: { phone: { contains: q } } },
    ];
    if (/^\d{1,9}$/.test(q)) or.push({ number: Number(q) });
    and.push({ OR: or });
  }
  return { AND: and };
}

export const HISTORY_PAGE_SIZE = 25;

export async function getHistory(scope: Scope, f: HistoryFilter, page: number) {
  const where = historyWhere(scope, f);
  const [total, rows, sum] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      include: historyInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * HISTORY_PAGE_SIZE,
      take: HISTORY_PAGE_SIZE,
    }),
    db.order.aggregate({ where: { AND: [where, { status: { not: "CANCELLED" } }] }, _sum: { total: true } }),
  ]);
  return {
    orders: rows.map(toHistory),
    total,
    revenue: sum._sum.total ?? 0,
    page,
    pageSize: HISTORY_PAGE_SIZE,
  };
}

/** Для CSV: не больше EXPORT_LIMIT строк, самые новые. */
export const EXPORT_LIMIT = 10_000;

export async function getHistoryForExport(scope: Scope, f: HistoryFilter) {
  const rows = await db.order.findMany({
    where: historyWhere(scope, f),
    include: historyInclude,
    orderBy: { createdAt: "desc" },
    take: EXPORT_LIMIT,
  });
  return rows.map(toHistory);
}

// ───────────── Новые заказы (уведомления) ─────────────

export type PendingOrders = {
  count: number;
  /** Новые заказы по кофейням: id → количество (только где они есть) */
  byShop: Record<string, number>;
  latest: { id: string; number: number; shop: string; total: number; amount: number; currency: string }[];
};

/** Заказы в статусе «Принят» во всех кофейнях сотрудника — для звука и счётчика в меню. */
export async function getPending(shops: AdminShop[]): Promise<PendingOrders> {
  const where: Prisma.OrderWhereInput = { shopId: { in: shops.map((s) => s.id) }, status: "NEW" };
  const [groups, latest] = await Promise.all([
    db.order.groupBy({ by: ["shopId"], where, _count: true }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, number: true, total: true, amount: true, currency: true, shop: { select: { name: true } } },
    }),
  ]);
  const byShop = Object.fromEntries(groups.map((g) => [g.shopId, g._count]));
  const count = groups.reduce((sum, g) => sum + g._count, 0);
  return { count, byShop, latest: latest.map((o) => ({ id: o.id, number: o.number, total: o.total, amount: Number(o.amount), currency: o.currency, shop: o.shop.name })) };
}
