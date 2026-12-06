import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";
import { getPending } from "@/lib/admin/insights";
import { staffShops } from "@/lib/admin/orders";

/** Новые (ещё не начатые) заказы во всех кофейнях сотрудника — для звука, уведомлений и счётчика в меню. */
export const GET = route(async (req) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const res = json(await getPending(await staffShops(auth)));
  res.headers.set("Cache-Control", "no-store");
  return res;
});
