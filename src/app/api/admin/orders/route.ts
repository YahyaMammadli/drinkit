import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, route } from "@/lib/api/handler";
import { getBoard, staffShops } from "@/lib/admin/orders";

/** Доска заказов. ?shopId= — для SUPERADMIN; ADMIN всегда видит свою кофейню. */
export const GET = route(async (req) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const shops = await staffShops(auth);
  const wanted = new URL(req.url).searchParams.get("shopId");
  const shop = shops.find((s) => s.id === wanted) ?? shops[0];
  if (!shop) return json({ shops, shopId: null, orders: [], stats: { count: 0, revenue: 0, avgCheck: 0 } });
  return json({ shops, shopId: shop.id, ...(await getBoard(shop.id)) });
});
