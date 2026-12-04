import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { AppError } from "@/lib/auth/errors";
import { json, route } from "@/lib/api/handler";
import { orderInclude, toOrderView } from "@/lib/orders/service";

/** Статус заказа (опрос раз в 5–10 с). Видит владелец, ADMIN своей кофейни и SUPERADMIN. */
export const GET = route<RouteContext<"/api/orders/[id]">>(async (req, ctx) => {
  const auth = await requireAuth(req);
  const { id } = await ctx.params;
  const order = await db.order.findUnique({ where: { id }, include: orderInclude });

  const allowed =
    order &&
    (order.userId === auth.sub ||
      auth.role === "SUPERADMIN" ||
      (auth.role === "ADMIN" && auth.shopId === order.shopId));
  // 404 и для чужого заказа — не раскрываем, что такой id существует
  if (!allowed) throw new AppError(404, "NOT_FOUND", "Заказ не найден");

  return json({ order: toOrderView(order) });
});
