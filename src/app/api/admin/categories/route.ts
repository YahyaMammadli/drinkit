import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { createCategory, listCategories } from "@/lib/admin/menu";
import { categorySchema } from "@/lib/validation/admin";

export const GET = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  return json({ categories: await listCategories() });
});

export const POST = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  await createCategory(await parseBody(req, categorySchema));
  return json({ categories: await listCategories() }, 201);
});
