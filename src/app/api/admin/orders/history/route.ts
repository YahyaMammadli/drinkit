import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";
import { getHistory, resolveScope } from "@/lib/admin/insights";
import { historyQuerySchema, queryOf } from "@/lib/validation/insights";

/** История заказов с фильтрами: статус, даты, поиск по номеру, коду, имени, email или телефону. */
export const GET = route(async (req) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const { shopId, page, ...filter } = historyQuerySchema.parse(queryOf(req));
  const scope = await resolveScope(auth, shopId ?? null);
  return json({ shops: scope.shops, shopId: scope.shopId, ...(await getHistory(scope, filter, page)) });
});
