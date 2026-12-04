import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { assignAdmin, listShops, listStaff } from "@/lib/admin/staff";
import { assignAdminSchema } from "@/lib/validation/admin";

const payload = async () => {
  const [admins, shops] = await Promise.all([listStaff(), listShops()]);
  return { admins, shops: shops.map((s) => ({ id: s.id, name: s.name })) };
};

export const GET = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  return json(await payload());
});

/** Назначить ADMIN по email существующего пользователя. */
export const POST = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { email, shopId } = await parseBody(req, assignAdminSchema);
  await assignAdmin(email, shopId);
  return json(await payload(), 201);
});
