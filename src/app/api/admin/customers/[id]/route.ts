import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { getCustomer, setCustomerBlocked } from "@/lib/admin/customers";
import { customerBlockSchema } from "@/lib/validation/insights";

type Ctx = RouteContext<"/api/admin/customers/[id]">;

/** Карточка клиента: показатели и последние 10 заказов. */
export const GET = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { id } = await ctx.params;
  return json({ customer: await getCustomer(id) });
});

/** Заблокировать / разблокировать гостя. */
export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { id } = await ctx.params;
  const { blocked } = await parseBody(req, customerBlockSchema);
  return json({ customer: await setCustomerBlocked(id, blocked) });
});
