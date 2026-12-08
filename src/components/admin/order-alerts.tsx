"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useI18n } from "@/i18n/client";
import type { PendingOrders } from "@/lib/admin/insights";
import { useMoney } from "@/lib/currency/use-money";
import { http } from "@/lib/http";
import { useAdminNotifications } from "@/stores/admin-notifications";

const POLL_MS = 10_000;

export const useAlertPrefs = create<{ sound: boolean; setSound: (v: boolean) => void }>()(
  persist((set) => ({ sound: true, setSound: (sound) => set({ sound }) }), { name: "drinkit-admin-alerts", version: 1 }),
);

let audio: AudioContext | null = null;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  audio ??= new Ctx();
  if (audio.state === "suspended") void audio.resume();
}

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

export const canNotify = () => typeof Notification !== "undefined";

export function notify(title: string, body: string, tag: string, onClick?: () => void) {
  if (!canNotify() || Notification.permission !== "granted") return;
  const n = new Notification(title, { body, tag, icon: "/favicon.ico" });
  n.onclick = () => {
    window.focus();
    onClick?.();
    n.close();
  };
}

const PendingContext = createContext<Pick<PendingOrders, "count" | "byShop">>({ count: 0, byShop: {} });
export const usePendingCount = () => useContext(PendingContext).count;
export const usePendingByShop = () => useContext(PendingContext).byShop;

export function OrderAlertsProvider({ children }: { children: ReactNode }) {
  const { d, t, href } = useI18n();
  const al = d.admin.alerts;
  const { format } = useMoney();
  const router = useRouter();
  const sound = useAlertPrefs((s) => s.sound);
  const [pending, setPending] = useState<Pick<PendingOrders, "count" | "byShop">>({ count: 0, byShop: {} });
  const { count } = pending;
  const seen = useRef<Set<string> | null>(null);
  const latest = useRef({ sound, al, t, format, href, router });
  useEffect(() => {
    latest.current = { sound, al, t, format, href, router };
  });

  const poll = useCallback(async () => {
    try {
      const { data } = await http.get<PendingOrders>("/admin/orders/pending");
      setPending({ count: data.count, byShop: data.byShop });
      useAdminNotifications.getState().add(data.latest);
      const ids = data.latest.map((o) => o.id);
      if (seen.current) {
        const fresh = data.latest.filter((o) => !seen.current!.has(o.id));
        if (fresh.length) {
          const { sound: on, al: a, t: tr, format: money, href: link, router: r } = latest.current;
          if (on) playChime();
          const first = fresh[0];
          const title = fresh.length === 1 ? tr(a.newOrder, { number: first.number }) : tr(a.newOrders, { count: fresh.length });
          const body = tr(a.notifyBody, { shop: first.shop, total: money(first.amount, first.currency) });
          toast.info(title, { description: body, action: { label: d.admin.nav.orders, onClick: () => r.push(link("/admin")) } });
          if (on) notify(title, body, `drinkit-order-${first.id}`, () => r.push(link("/admin")));
        }
        for (const id of ids) seen.current.add(id);
      } else {
        seen.current = new Set(ids);
      }
    } catch {}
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

  return <PendingContext.Provider value={pending}>{children}</PendingContext.Provider>;
}
