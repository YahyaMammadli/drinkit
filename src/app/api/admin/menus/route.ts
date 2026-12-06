import { requireAuth, STAFF_ROLES } from "@/lib/api/guard";
import { json, parseBody, route } from "@/lib/api/handler";
import { AppError } from "@/lib/auth/errors";
import { canToggleMenu } from "@/lib/menu/kinds";
import { getMenuSwitches, setMenuSwitch } from "@/lib/menu/switches";
import { menuSwitchSchema } from "@/lib/validation/admin";

export const GET = route(async (req) => {
  await requireAuth(req, { roles: STAFF_ROLES });
  return json({ switches: await getMenuSwitches() });
});

/** Включить или выключить меню на сайте. Постоянное — только SUPERADMIN. */
export const PUT = route(async (req) => {
  const auth = await requireAuth(req, { roles: STAFF_ROLES });
  const { kind, enabled } = await parseBody(req, menuSwitchSchema);
  if (!canToggleMenu(auth.role, kind)) throw new AppError(403, "MENU_SUPERADMIN_ONLY");
  return json({ switches: await setMenuSwitch(kind, enabled) });
});
