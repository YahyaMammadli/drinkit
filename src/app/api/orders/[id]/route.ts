import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { AppError } from "@/lib/auth/errors";
import { json, route } from "@/lib/api/handler";
import { requestLocale } from "@/i18n/request";
import { orderInclude, toGuestOrderViews } from "@/lib/orders/service";

export const GET = route<RouteContext<"/api/orders/[id]">>(async (req, ctx) => {
  const auth = await requireAuth(req);
  const { id } = await ctx.params;
  const order = await db.order.findUnique({ where: { id }, include: orderInclude });

  const allowed =
    order &&
    (order.userId === auth.sub ||
      auth.role === "SUPERADMIN" ||
      (auth.role === "ADMIN" && auth.shopId === order.shopId));
  if (!allowed) throw new AppError(404, "ORDER_NOT_FOUND");

  const [view] = await toGuestOrderViews([order], requestLocale(req));
  return json({ order: view });
});
