"use client";

import { LockIcon } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Skeleton, Toggle } from "@/components/admin/ui";
import { MENU_ICONS } from "@/components/menu/menu-kind";
import { useI18n } from "@/i18n/client";
import { apiError, http } from "@/lib/http";
import { canToggleMenu, MENU_KINDS, type MenuKind, type MenuSwitches as Switches } from "@/lib/menu/kinds";
import { cn } from "@/lib/utils";

/** Переключатели меню на сайте: что включено — то видят и могут заказать гости. */
export function MenuSwitches({ counts }: { counts: Partial<Record<MenuKind, number>> }) {
  const { d, t } = useI18n();
  const s = d.admin.menu.switches;
  const role = useSession().data?.user?.role;
  const [switches, setSwitches] = useState<Switches | null>(null);
  const [saving, setSaving] = useState<MenuKind | null>(null);

  useEffect(() => {
    let alive = true;
    http
      .get<{ switches: Switches }>("/admin/menus")
      .then(({ data }) => alive && setSwitches(data.switches))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [d.errors.NETWORK]);

  async function toggle(kind: MenuKind, enabled: boolean) {
    setSaving(kind);
    try {
      const { data } = await http.put<{ switches: Switches }>("/admin/menus", { kind, enabled });
      setSwitches(data.switches);
      toast.success(t(enabled ? s.on : s.off, { name: d.menu.kinds[kind] }));
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <section aria-labelledby="menu-switches" className="flex flex-col gap-3 rounded-[20px] bg-card p-4 sm:p-5">
      <div>
        <h2 id="menu-switches" className="font-extrabold">{s.title}</h2>
        <p className="text-sm text-muted-foreground">{s.text}</p>
      </div>
      {!switches ? (
        <Skeleton className="h-20" />
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {MENU_KINDS.map((kind) => {
            const Icon = MENU_ICONS[kind];
            const on = switches[kind];
            const allowed = canToggleMenu(role, kind);
            return (
              <li key={kind}>
                <label className={cn("flex items-center gap-3 rounded-[14px] p-3 transition-colors", on ? "bg-ice" : "bg-muted/60", allowed && "cursor-pointer")}>
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", on ? "bg-primary text-white" : "bg-card text-muted-foreground")}>
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-tight font-bold">{d.menu.kinds[kind]}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      {allowed ? t(s.count, { count: counts[kind] ?? 0 }) : <><LockIcon className="size-3" aria-hidden /> {s.superadminOnly}</>}
                    </span>
                  </span>
                  <Toggle
                    checked={on}
                    disabled={!allowed || saving !== null}
                    onCheckedChange={(v) => toggle(kind, v)}
                    aria-label={d.menu.kinds[kind]}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
