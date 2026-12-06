import { requireAuth } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { db } from "@/lib/db";
import { getSiteSettings, updateSiteSettings } from "@/lib/site/settings";
import { siteSettingsSchema } from "@/lib/validation/site";

async function view() {
  const winterCategories = await db.category.findMany({
    where: { winterOnly: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, isHidden: true, _count: { select: { products: true } } },
  });
  return {
    settings: await getSiteSettings(),
    winterCategories: winterCategories.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })),
  };
}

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
