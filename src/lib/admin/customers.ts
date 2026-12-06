import "server-only";
import type { Prisma, Role } from "@/generated/prisma/client";
import { AppError } from "@/lib/auth/errors";
import { revokeAllUserTokens } from "@/lib/auth/tokens";
import { db } from "@/lib/db";
import { orderInclude, toOrderView } from "@/lib/orders/service";
import type { OrderView } from "@/lib/orders/types";

export type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  verified: boolean;
  blockedAt: string | null;
  createdAt: string;
  orders: number;
  spent: number;
  lastOrderAt: string | null;
};

export type CustomerFilter = "all" | "blocked" | "unverified" | "staff";

export const CUSTOMERS_PAGE_SIZE = 25;

function customersWhere(q: string | undefined, filter: CustomerFilter): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = [];
  if (filter === "blocked") and.push({ blockedAt: { not: null } });
  if (filter === "unverified") and.push({ emailVerified: null });
  if (filter === "staff") and.push({ role: { in: ["ADMIN", "SUPERADMIN"] } });
  if (q) {
    and.push({
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
      ],
    });
  }
  return { AND: and };
}

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  emailVerified: true,
  blockedAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;
type UserRow = Prisma.UserGetPayload<{ select: typeof userSelect }>;

/** Сумма покупок и последний заказ — по невыкупленным (отменённым) не считаем. */
async function withStats(users: UserRow[]): Promise<CustomerRow[]> {
  const stats = await db.order.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((u) => u.id) }, status: { not: "CANCELLED" } },
    _count: true,
    _sum: { total: true },
    _max: { createdAt: true },
  });
  const byUser = new Map(stats.map((s) => [s.userId, s]));
  return users.map((u) => {
    const s = byUser.get(u.id);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      verified: Boolean(u.emailVerified),
      blockedAt: u.blockedAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
      orders: s?._count ?? 0,
      spent: s?._sum.total ?? 0,
      lastOrderAt: s?._max.createdAt?.toISOString() ?? null,
    };
  });
}

export async function listCustomers(q: string | undefined, filter: CustomerFilter, page: number) {
  const where = customersWhere(q, filter);
  const [total, users, blocked] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      select: userSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * CUSTOMERS_PAGE_SIZE,
      take: CUSTOMERS_PAGE_SIZE,
    }),
    db.user.count({ where: { blockedAt: { not: null } } }),
  ]);
  return { customers: await withStats(users), total, blocked, page, pageSize: CUSTOMERS_PAGE_SIZE };
}

export type CustomerDetail = CustomerRow & { recentOrders: OrderView[] };

export async function getCustomer(id: string): Promise<CustomerDetail> {
  const user = await db.user.findUnique({ where: { id }, select: userSelect });
  if (!user) throw new AppError(404, "CUSTOMER_NOT_FOUND");
  const [row] = await withStats([user]);
  const recent = await db.order.findMany({ where: { userId: id }, include: orderInclude, orderBy: { createdAt: "desc" }, take: 10 });
  return { ...row, recentOrders: recent.map(toOrderView) };
}

/**
 * Блокировка гостя: войти и заказать он больше не сможет, все сессии отзываются.
 * Сотрудников не блокируем — сначала снимите роль в «Администраторах».
 */
export async function setCustomerBlocked(id: string, blocked: boolean) {
  const user = await db.user.findUnique({ where: { id }, select: { role: true, blockedAt: true } });
  if (!user) throw new AppError(404, "CUSTOMER_NOT_FOUND");
  if (user.role !== "USER") throw new AppError(409, "CUSTOMER_IS_STAFF");
  if (blocked !== Boolean(user.blockedAt)) {
    await db.user.update({ where: { id }, data: { blockedAt: blocked ? new Date() : null } });
  }
  if (blocked) await revokeAllUserTokens(id);
  return getCustomer(id);
}
