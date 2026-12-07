import { connection } from "next/server";
import { requestLocale } from "@/i18n/request";
import { json, route } from "@/lib/api/handler";
import { getMenu } from "@/lib/menu/queries";

export const GET = route(async (req) => {
  await connection();
  return json({ menu: await getMenu(requestLocale(req)) });
});
