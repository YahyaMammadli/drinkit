import { json, route } from "@/lib/api/handler";
import { getSiteSettings } from "@/lib/site/settings";

export const GET = route(async () => {
  const res = json(await getSiteSettings());
  res.headers.set("Cache-Control", "no-store");
  return res;
});
