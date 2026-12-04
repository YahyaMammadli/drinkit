import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { listShops } from "@/lib/admin/staff";
import { shopSchema } from "@/lib/validation/admin";

export const GET = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  return json({ shops: await listShops() });
});

export const POST = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  await db.shop.create({ data: await parseBody(req, shopSchema) });
  return json({ shops: await listShops() }, 201);
});
