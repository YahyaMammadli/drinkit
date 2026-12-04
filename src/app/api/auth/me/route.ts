import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";

export const GET = route(async (req) => {
  const auth = await requireAuth(req);
  const user = await db.user.findUniqueOrThrow({
    where: { id: auth.sub },
    select: { id: true, name: true, email: true, phone: true, role: true, emailVerified: true, shopId: true },
  });
  return json({ user });
});
