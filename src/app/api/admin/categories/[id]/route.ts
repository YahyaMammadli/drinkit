import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { deleteCategory, listCategories, updateCategory } from "@/lib/admin/menu";
import { categoryPatchSchema } from "@/lib/validation/admin";

type Ctx = RouteContext<"/api/admin/categories/[id]">;

export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  await updateCategory((await ctx.params).id, await parseBody(req, categoryPatchSchema));
  return json({ categories: await listCategories() });
});

/** Удалить можно только пустую категорию — позиции сначала переносят или удаляют. */
export const DELETE = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  await deleteCategory((await ctx.params).id);
  return json({ categories: await listCategories() });
});
