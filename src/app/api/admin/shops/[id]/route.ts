import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { AppError } from "@/lib/auth/errors";
import { deleteShop, listShops } from "@/lib/admin/staff";
import { shopPatchSchema } from "@/lib/validation/admin";

type Ctx = RouteContext<"/api/admin/shops/[id]">;

export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { id } = await ctx.params;
  const data = await parseBody(req, shopPatchSchema);
  const { count } = await db.shop.updateMany({ where: { id }, data });
  if (!count) throw new AppError(404, "SHOP_NOT_FOUND");
  return json({ shops: await listShops() });
});

export const DELETE = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  await deleteShop((await ctx.params).id);
  return json({ shops: await listShops() });
});
