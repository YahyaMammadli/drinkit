import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { deleteProduct, setProductAvailability, updateProduct } from "@/lib/admin/menu";
import { productAvailabilitySchema, productSchema } from "@/lib/validation/admin";

type Ctx = RouteContext<"/api/admin/products/[id]">;

export const PUT = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  return json({ product: await updateProduct((await ctx.params).id, await parseBody(req, productSchema)) });
});

/** Стоп-лист: { isAvailable } */
export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  const { isAvailable } = await parseBody(req, productAvailabilitySchema);
  await setProductAvailability((await ctx.params).id, isAvailable);
  return json({ ok: true });
});

export const DELETE = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  await deleteProduct((await ctx.params).id);
  return json({ ok: true });
});
