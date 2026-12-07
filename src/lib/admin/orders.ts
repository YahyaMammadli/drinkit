import "server-only";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import type { AccessPayload } from "@/lib/auth/tokens";
import { AppError } from "@/lib/auth/errors";
import { db } from "@/lib/db";
import { orderInclude, toOrderView } from "@/lib/orders/service";
import type { OrderView } from "@/lib/orders/types";

export type AdminOrderView = OrderView & { customer: { name: string; phone: string | null } };
export type AdminShop = { id: string; name: string; address: string };
export type BoardStats = { count: number; revenue: number; avgCheck: number };

const ACTIVE: OrderStatus[] = ["NEW", "PREPARING", "READY"];

/** Разрешённые переходы статусов: только вперёд по цепочке или отмена активного заказа. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const include = { ...orderInclude, user: { select: { name: true, phone: true } } } satisfies Prisma.OrderInclude;
type Row = Prisma.OrderGetPayload<{ include: typeof include }>;
const toAdminView = (o: Row): AdminOrderView => ({ ...toOrderView(o), customer: o.user });

/** Кофейни, заказы которых видит сотрудник: ADMIN — свою, SUPERADMIN — все. */
export async function staffShops(auth: AccessPayload): Promise<AdminShop[]> {
  const select = { id: true, name: true, address: true };
  if (auth.role === "SUPERADMIN") return db.shop.findMany({ orderBy: { name: "asc" }, select });
  if (!auth.shopId) return [];
  return db.shop.findMany({ where: { id: auth.shopId }, select });
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Доска: все активные заказы + завершённые/отменённые за сегодня. */
export async function getBoard(shopId: string) {
  const today = startOfToday();
  const [active, finished, todayAgg] = await Promise.all([
    db.order.findMany({ where: { shopId, status: { in: ACTIVE } }, include, orderBy: { createdAt: "asc" } }),
    db.order.findMany({
      where: { shopId, status: { notIn: ACTIVE }, updatedAt: { gte: today } },
      include,
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    db.order.aggregate({
      where: { shopId, createdAt: { gte: today }, status: { not: "CANCELLED" } },
      _count: true,
      _sum: { total: true },
    }),
  ]);
  const count = todayAgg._count;
  const revenue = todayAgg._sum.total ?? 0;
  const stats: BoardStats = { count, revenue, avgCheck: count ? Math.round(revenue / count) : 0 };
  return { orders: [...active, ...finished].map(toAdminView), stats };
}

/**
 * Смена статуса. updateMany с условием на текущий статус — защита от гонки,
 * если два бариста нажали кнопки одновременно.
 */
export async function setOrderStatus(auth: AccessPayload, id: string, next: OrderStatus) {
  const order = await db.order.findUnique({ where: { id }, select: { shopId: true, status: true } });
  const visible = order && (auth.role === "SUPERADMIN" || auth.shopId === order.shopId);
  if (!visible) throw new AppError(404, "ORDER_NOT_FOUND");
  if (!TRANSITIONS[order.status].includes(next)) {
    throw new AppError(409, "STATUS_TRANSITION", { from: order.status, to: next });
  }
  await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id, status: order.status }, data: { status: next } });
    if (!count) throw new AppError(409, "STATUS_CONFLICT");
    // Отменённый заказ, оплаченный картой, возвращаем (пока заглушка — только отметка в базе)
    if (next === "CANCELLED") await tx.payment.updateMany({ where: { orderId: id, status: "PAID" }, data: { status: "REFUNDED" } });
  });
  return toAdminView(await db.order.findUniqueOrThrow({ where: { id }, include }));
}
