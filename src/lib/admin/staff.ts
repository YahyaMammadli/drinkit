import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/auth/errors";
import { revokeAllUserTokens } from "@/lib/auth/tokens";

// ───────────── Кофейни (SUPERADMIN) ─────────────

export type AdminShopRow = {
  id: string;
  name: string;
  address: string;
  openingHours: string;
  acceptsOrders: boolean;
  adminCount: number;
  orderCount: number;
};

export async function listShops(): Promise<AdminShopRow[]> {
  const rows = await db.shop.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { admins: true, orders: true } } },
  });
  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    address: s.address,
    openingHours: s.openingHours,
    acceptsOrders: s.acceptsOrders,
    adminCount: s._count.admins,
    orderCount: s._count.orders,
  }));
}

async function findShop(id: string) {
  const shop = await db.shop.findUnique({ where: { id }, include: { _count: { select: { orders: true } } } });
  if (!shop) throw new AppError(404, "SHOP_NOT_FOUND", { fields: { shopId: "SHOP_NOT_FOUND" } });
  return shop;
}

/** Кофейню с заказами не удаляем (история заказов) — её можно закрыть для онлайн-заказов. */
export async function deleteShop(id: string) {
  const shop = await findShop(id);
  if (shop._count.orders) throw new AppError(409, "SHOP_HAS_ORDERS");
  await db.shop.delete({ where: { id } });
}

// ───────────── Администраторы (SUPERADMIN) ─────────────

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "SUPERADMIN";
  shop: { id: string; name: string } | null;
};

export async function listStaff(): Promise<StaffRow[]> {
  const rows = await db.user.findMany({
    where: { role: { in: ["ADMIN", "SUPERADMIN"] } },
    orderBy: [{ role: "desc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, shop: { select: { id: true, name: true } } },
  });
  return rows as StaffRow[];
}

/**
 * Назначить ADMIN. Только пользователю с подтверждённой почтой; SUPERADMIN не трогаем.
 * Роль попадёт в токен при следующей ротации, поэтому старые сессии отзываем — человек войдёт заново.
 */
export async function assignAdmin(email: string, shopId: string) {
  await findShop(shopId);
  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new AppError(404, "USER_NOT_FOUND", { fields: { email: "USER_NOT_FOUND" } });
  if (user.role === "SUPERADMIN") throw new AppError(409, "SUPERADMIN_LOCKED", { fields: { email: "SUPERADMIN_LOCKED" } });
  if (!user.emailVerified) throw new AppError(409, "USER_NOT_VERIFIED", { fields: { email: "USER_NOT_VERIFIED" } });
  await db.user.update({ where: { id: user.id }, data: { role: "ADMIN", shopId } });
  await revokeAllUserTokens(user.id);
}

async function findAdmin(id: string) {
  const user = await db.user.findUnique({ where: { id } });
  if (!user || user.role === "USER") throw new AppError(404, "USER_NOT_FOUND");
  if (user.role === "SUPERADMIN") throw new AppError(409, "SUPERADMIN_LOCKED");
  return user;
}

export async function moveAdmin(id: string, shopId: string) {
  const user = await findAdmin(id);
  await findShop(shopId);
  if (user.shopId === shopId) return;
  await db.user.update({ where: { id }, data: { shopId } });
  await revokeAllUserTokens(id);
}

export async function revokeAdmin(id: string) {
  await findAdmin(id);
  await db.user.update({ where: { id }, data: { role: "USER", shopId: null } });
  await revokeAllUserTokens(id);
}
