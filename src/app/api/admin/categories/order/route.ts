import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { listCategories, reorderCategories } from "@/lib/admin/menu";
import { reorderSchema } from "@/lib/validation/admin";

export const PUT = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  await reorderCategories((await parseBody(req, reorderSchema)).ids);
  return json({ categories: await listCategories() });
});
