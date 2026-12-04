import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { AppError } from "@/lib/auth/errors";
import { getCurrencies } from "@/lib/currency/queries";
import { BASE_CURRENCY } from "@/lib/currency/types";
import { updateCurrenciesSchema } from "@/lib/validation/currency";

export const GET = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  return json({ currencies: await getCurrencies(false) });
});

/** Курсы меняет только SUPERADMIN. Рубль — базовая валюта: курс 1, всегда включён. */
export const PUT = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  const { currencies } = await parseBody(req, updateCurrenciesSchema);

  const known = new Set((await db.currency.findMany({ select: { code: true } })).map((c) => c.code));
  const unknown = currencies.find((c) => !known.has(c.code));
  if (unknown) throw new AppError(404, "CURRENCY_NOT_FOUND", { code: unknown.code });

  await db.$transaction(
    currencies
      .filter((c) => c.code !== BASE_CURRENCY)
      .map((c) => db.currency.update({ where: { code: c.code }, data: { rate: c.rate, enabled: c.enabled } })),
  );
  return json({ currencies: await getCurrencies(false) });
});
