"use client";

import { BellIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Toggle } from "@/components/admin/ui";
import { useI18n } from "@/i18n/client";
import { useMoney } from "@/lib/currency/use-money";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { useAdminNotifications } from "@/stores/admin-notifications";
import { canNotify, notify, playChime, unlockAudio, useAlertPrefs } from "./order-alerts";

/** «5 мин назад» на языке интерфейса. */
function useTimeAgo() {
  const { locale } = useI18n();
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  return (at: number, now: number) => {
    const min = Math.round((at - now) / 60_000);
    if (Math.abs(min) < 60) return rtf.format(min, "minute");
    const h = Math.round(min / 60);
    return Math.abs(h) < 24 ? rtf.format(h, "hour") : rtf.format(Math.round(h / 24), "day");
  };
}

/** Звук и системные уведомления. Включаются только с разрешения браузера — сразу шлём пробное. */
function useSystemAlerts() {
  const al = useI18n().d.admin.alerts;
  const { sound, setSound } = useAlertPrefs();
  const hydrated = useHydrated();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  useEffect(() => {
    // разрешение известно только в браузере и может поменяться в настройках сайта
    const read = () => setPermission(canNotify() ? Notification.permission : "unsupported");
    read();
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, []);
  const on = hydrated && sound && permission !== "denied" && permission !== "default";

  async function setOn(next: boolean) {
    unlockAudio();
    if (!next) {
      setSound(false);
      toast(al.soundOff);
      return;
    }
    let p = permission;
    if (p === "default") p = await Notification.requestPermission();
    setPermission(p);
    if (p === "denied") {
      toast.error(al.notifyDenied);
      return;
    }
    setSound(true);
    playChime();
    toast.success(al.soundOn);
    notify(al.notifyOn, al.notifyTest, "drinkit-test");
  }

  return { on, setOn };
}

/** Колокольчик в шапке админки: список уведомлений о новых заказах. */
export function NotificationsMenu() {
  const { d, t, href } = useI18n();
  const al = d.admin.alerts;
  const router = useRouter();
  const { rub, format } = useMoney();
  const timeAgo = useTimeAgo();
  const hydrated = useHydrated();
  const { items, markRead, markAllRead } = useAdminNotifications();
  const system = useSystemAlerts();
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(true);
  const [now, setNow] = useState(0);

  const all = hydrated ? items : [];
  const unread = all.filter((n) => !n.read).length;
  const list = unreadOnly ? all.filter((n) => !n.read) : all;

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) setNow(Date.now());
  }

  function openOrder(id: string) {
    markRead(id);
    setOpen(false);
    router.push(href("/admin"));
  }

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger
        aria-label={unread ? `${al.title}: ${unread}` : al.title}
        title={al.title}
        className={cn(
          "relative grid size-10 place-items-center rounded-full transition-colors",
          open || unread ? "bg-primary text-white hover:bg-primary/90" : "bg-card text-muted-foreground hover:text-ink",
        )}
      >
        <BellIcon className="size-4" aria-hidden />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-[10px] font-extrabold text-coal">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 flex w-[min(360px,calc(100vw-24px))] flex-col rounded-[20px] bg-card text-ink shadow-card ring-1 ring-line"
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-5">
            <h2 className="text-lg font-extrabold">{al.title}</h2>
            <Popover.Close aria-label={d.common.close} className="-m-1 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-ink">
              <XIcon className="size-4" />
            </Popover.Close>
          </div>

          <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="size-4 accent-primary" />
              {al.unreadOnly}
            </label>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-sm font-semibold text-primary hover:underline">
                {al.readAll}
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto border-t border-line">
            {list.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted-foreground italic">{unreadOnly ? al.emptyUnread : al.empty}</p>
            ) : (
              <ul className="flex flex-col p-2">
                {list.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openOrder(n.id)}
                      className="flex w-full items-start gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors hover:bg-muted"
                    >
                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm", n.read ? "font-semibold text-muted-foreground" : "font-bold")}>
                          {t(al.newOrder, { number: n.number })}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{t(al.notifyBody, { shop: n.shop, total: n.currency && n.amount !== undefined ? format(n.amount, n.currency) : rub(n.total) })}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">{now ? timeAgo(n.at, now) : ""}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-line px-5 py-4">
            <span className="min-w-0">
              <span className="block text-sm font-bold">{al.system}</span>
              <span className="block text-xs text-muted-foreground">{al.systemHint}</span>
            </span>
            <Toggle checked={system.on} onCheckedChange={system.setOn} aria-label={al.system} />
          </label>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
