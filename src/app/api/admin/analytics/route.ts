import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";
import { getAnalytics, resolveScope } from "@/lib/admin/insights";
import { analyticsQuerySchema, queryOf } from "@/lib/validation/insights";

export const GET = route(async (req) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const { shopId, days } = analyticsQuerySchema.parse(queryOf(req));
  const scope = await resolveScope(auth, shopId ?? null);
  return json({ shops: scope.shops, shopId: scope.shopId, analytics: await getAnalytics(scope, days) });
});
