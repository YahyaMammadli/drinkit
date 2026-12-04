import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { setOrderStatus } from "@/lib/admin/orders";
import { orderStatusSchema } from "@/lib/validation/admin";

export const PATCH = route<RouteContext<"/api/admin/orders/[id]">>(async (req, ctx) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const { id } = await ctx.params;
  const { status } = await parseBody(req, orderStatusSchema);
  return json({ order: await setOrderStatus(auth, id, status) });
});
