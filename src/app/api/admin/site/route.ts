import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { getSiteSettings, updateSiteSettings } from "@/lib/site/settings";
import { siteSettingsSchema } from "@/lib/validation/site";

const view = async () => ({ settings: await getSiteSettings() });

export const GET = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  return json(await view());
});

/** Оформление сайта меняет только SUPERADMIN. */
export const PUT = route(async (req) => {
  await requireAuth(req, { roles: ["SUPERADMIN"] });
  await updateSiteSettings(await parseBody(req, siteSettingsSchema));
  return json(await view());
});
