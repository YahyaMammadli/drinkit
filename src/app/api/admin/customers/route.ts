import { requireAuth } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";
import { listCustomers } from "@/lib/admin/customers";
import { customersQuerySchema, queryOf } from "@/lib/validation/insights";

/** Клиенты — только SUPERADMIN. */
export const GET = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { q, filter, page } = customersQuerySchema.parse(queryOf(req));
  return json(await listCustomers(q, filter, page));
});
