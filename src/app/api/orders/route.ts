import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { requestLocale } from "@/i18n/request";
import { createOrder, orderInclude, toGuestOrderViews } from "@/lib/orders/service";
import { createOrderSchema } from "@/lib/validation/order";

export const GET = route(async (req) => {
  const auth = await requireAuth(req);
  const orders = await db.order.findMany({
    where: { userId: auth.sub },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: orderInclude,
  });
  return json({ orders: await toGuestOrderViews(orders, requestLocale(req)) });
});

export const POST = route(async (req) => {
  const auth = await requireAuth(req, { verified: true });
  const input = await parseBody(req, createOrderSchema);
  const order = await createOrder(auth.sub, input);
  return json({ order }, 201);
});
