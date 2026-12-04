import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { listShops, listStaff, moveAdmin, revokeAdmin } from "@/lib/admin/staff";
import { updateAdminSchema } from "@/lib/validation/admin";

type Ctx = RouteContext<"/api/admin/admins/[id]">;

const payload = async () => {
  const [admins, shops] = await Promise.all([listStaff(), listShops()]);
  return { admins, shops: shops.map((s) => ({ id: s.id, name: s.name })) };
};

/** Перевести ADMIN в другую кофейню. */
export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { shopId } = await parseBody(req, updateAdminSchema);
  await moveAdmin((await ctx.params).id, shopId);
  return json(await payload());
});

/** Снять роль ADMIN (пользователь остаётся гостем). */
export const DELETE = route<Ctx>(async (req, ctx) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  await revokeAdmin((await ctx.params).id);
  return json(await payload());
});
