import { connection } from "next/server";
import { json, route } from "@/lib/api/handler";
import { getCurrencies } from "@/lib/currency/queries";

/** Валюты отображения с курсами (публично). */
export const GET = route(async () => {
  await connection();
  return json({ currencies: await getCurrencies() });
});
