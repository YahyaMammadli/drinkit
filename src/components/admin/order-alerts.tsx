"use client";

import { BellOffIcon, BellRingIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useI18n } from "@/i18n/client";
import type { PendingOrders } from "@/lib/admin/insights";
import { useMoney } from "@/lib/currency/use-money";
import { http } from "@/lib/http";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

const POLL_MS = 10_000;

/** Личная настройка сотрудника на этом устройстве. */
const useAlertPrefs = create<{ sound: boolean; setSound: (v: boolean) => void }>()(
  persist((set) => ({ sound: true, setSound: (sound) => set({ sound }) }), { name: "drinkit-admin-alerts", version: 1 }),
);

// ───────────── Звук ─────────────

let audio: AudioContext | null = null;

/** Браузер разрешает звук только после действия пользователя — готовим AudioContext на первом клике. */
function unlockAudio() {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  audio ??= new Ctx();
  if (audio.state === "suspended") void audio.resume();
}

/** Короткий «динь-дон»: два мягких тона, без файлов. */
export function playChime() {
  if (!audio || audio.state !== "running") return;
  const now = audio.currentTime;
  for (const [i, freq] of [880, 1318.5].entries()) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const start = now + i * 0.18;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 1);
  }
}

// ───────────── Опрос новых заказов ─────────────

const PendingContext = createContext(0);
/** Сколько заказов ждут, пока их возьмут в работу, — для счётчика в меню. */
export const usePendingCount = () => useContext(PendingContext);

/**
 * Следит за новыми заказами на любой странице админки: звук, уведомление браузера,
 * всплывашка со ссылкой на доску и счётчик в заголовке вкладки.
 * Первый ответ только запоминает текущие заказы — о старых не сигналим.
 */
export function OrderAlertsProvider({ children }: { children: ReactNode }) {
  const { d, t, href } = useI18n();
  const al = d.admin.alerts;
  const { rub } = useMoney();
  const router = useRouter();
  const sound = useAlertPrefs((s) => s.sound);
  const [count, setCount] = useState(0);
  const seen = useRef<Set<string> | null>(null);
  // Свежие значения для колбэка опроса без его пересоздания
  const latest = useRef({ sound, al, t, rub, href, router });
  useEffect(() => {
    latest.current = { sound, al, t, rub, href, router };
  });

  const poll = useCallback(async () => {
    try {
      const { data } = await http.get<PendingOrders>("/admin/orders/pending");
      setCount(data.count);
      const ids = data.latest.map((o) => o.id);
      if (seen.current) {
        const fresh = data.latest.filter((o) => !seen.current!.has(o.id));
        if (fresh.length) {
          const { sound: on, al: a, t: tr, rub: money, href: link, router: r } = latest.current;
          if (on) playChime();
          const first = fresh[0];
          const title = fresh.length === 1 ? tr(a.newOrder, { number: first.number }) : tr(a.newOrders, { count: fresh.length });
          const body = tr(a.notifyBody, { shop: first.shop, total: money(first.total) });
          toast.info(title, { description: body, action: { label: d.admin.nav.orders, onClick: () => r.push(link("/admin")) } });
          if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
            const n = new Notification(title, { body, tag: `drinkit-order-${first.id}`, icon: "/favicon.ico" });
            n.onclick = () => {
              window.focus();
              r.push(link("/admin"));
              n.close();
            };
          }
        }
        for (const id of ids) seen.current.add(id);
      } else {
        seen.current = new Set(ids);
      }
    } catch {
      // Нет связи — попробуем на следующем шаге, доска сама покажет ошибку
    }
  }, [d.admin.nav.orders]);

  useEffect(() => {
    const first = setTimeout(() => void poll(), 0);
    const timer = setInterval(() => void poll(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void poll();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, [poll]);

  // «(3) Заказы · drinkit» — видно даже на соседней вкладке
  useEffect(() => {
    const strip = (s: string) => s.replace(/^\(\d+\) /, "");
    const apply = () => {
      const base = strip(document.title);
      const next = count > 0 ? `(${count}) ${base}` : base;
      if (document.title !== next) document.title = next;
    };
    apply();
    const obs = new MutationObserver(apply);
    const head = document.querySelector("head");
    if (head) obs.observe(head, { subtree: true, childList: true, characterData: true });
    return () => {
      obs.disconnect();
      document.title = strip(document.title);
    };
  }, [count]);

  return <PendingContext.Provider value={count}>{children}</PendingContext.Provider>;
}

/** Кнопка в шапке: звук новых заказов вкл/выкл. При включении просим разрешение на уведомления браузера. */
export function AlertsToggle() {
  const { d } = useI18n();
  const al = d.admin.alerts;
  const { sound, setSound } = useAlertPrefs();
  // настройка из localStorage известна только в браузере
  const on = useHydrated() && sound;
  const Icon = on ? BellRingIcon : BellOffIcon;

  async function toggle() {
    unlockAudio();
    const next = !on;
    setSound(next);
    if (!next) {
      toast(al.soundOff);
      return;
    }
    playChime();
    toast.success(al.soundOn);
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "default") {
      const res = await Notification.requestPermission();
      if (res === "granted") toast.success(al.notifyOn);
    } else if (Notification.permission === "denied") {
      toast(al.notifyDenied);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? al.muteSound : al.enableSound}
      title={on ? al.muteSound : al.enableSound}
      className={cn(
        "grid size-10 place-items-center rounded-full transition-colors",
        on ? "bg-primary text-white hover:bg-primary/90" : "bg-card text-muted-foreground hover:text-ink",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
