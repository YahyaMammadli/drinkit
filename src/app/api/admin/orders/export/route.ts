import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { route } from "@/lib/api/handler";
import { dayKey } from "@/lib/admin/analytics-core";
import { toCsv } from "@/lib/admin/csv";
import { getHistoryForExport, resolveScope } from "@/lib/admin/insights";
import { dictionaries } from "@/i18n/dictionaries";
import { requestLocale } from "@/i18n/request";
import { itemName } from "@/lib/menu/localize";
import { historyQuerySchema, queryOf } from "@/lib/validation/insights";

/** CSV по тем же фильтрам, что и история (без страниц, до 10 000 строк). Ссылка открывается с cookie-сессией. */
export const GET = route(async (req) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const { shopId, page: _page, ...filter } = historyQuerySchema.parse(queryOf(req));
  void _page;
  const scope = await resolveScope(auth, shopId ?? null);
  const orders = await getHistoryForExport(scope, filter);
  const locale = requestLocale(req);
  const d = dictionaries[locale];
  // Excel с разделителем «;» (ru, az) ждёт десятичную запятую — иначе 196.85 станет текстом или датой
  const decimal = (n: number) => (locale === "en" ? String(n) : String(n).replace(".", ","));
  const c = d.admin.history.csv;
  const pad = (n: number) => String(n).padStart(2, "0");
  const csv = toCsv(
    [c.number, c.date, c.time, c.shop, c.status, c.customer, c.email, c.phone, c.items, c.comment, c.code, c.total, c.amount, c.currency],
    orders.map((o) => {
      const at = new Date(o.createdAt);
      return [
        o.number,
        dayKey(at),
        `${pad(at.getHours())}:${pad(at.getMinutes())}`,
        o.shop.name,
        d.order.status[o.status],
        o.customer.name,
        o.customer.email,
        o.customer.phone,
        o.items.map((i) => `${itemName(i, locale)} ${i.sizeLabel}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", "),
        o.comment,
        o.pickupCode,
        o.total,
        decimal(o.amount),
        o.currency,
      ];
    }),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="drinkit-orders-${dayKey(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
