import { json, route } from "@/lib/api/handler";
import { getSiteSettings } from "@/lib/site/settings";

/** Публичные настройки оформления: клиент включает зимнюю тему по ним. */
export const GET = route(async () => {
  const res = json(await getSiteSettings());
  res.headers.set("Cache-Control", "no-store");
  return res;
});
