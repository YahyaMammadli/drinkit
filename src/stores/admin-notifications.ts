"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AdminNotification = {
  /** id заказа — одно уведомление на заказ */
  id: string;
  number: number;
  shop: string;
  /** сумма в рублях */
  total: number;
  /** сумма к оплате в валюте заказа (у уведомлений, сохранённых до валют, их нет) */
  amount?: number;
  currency?: string;
  /** когда уведомление появилось, мс */
  at: number;
  read: boolean;
};

const LIMIT = 50;

type State = {
  items: AdminNotification[];
  /** Добавляет новые заказы сверху; уже известные не трогает. */
  add: (orders: Omit<AdminNotification, "at" | "read">[]) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
};

/** Уведомления о новых заказах в админке — на этом устройстве, последние 50. */
export const useAdminNotifications = create<State>()(
  persist(
    (set) => ({
      items: [],
      add: (orders) =>
        set((s) => {
          const known = new Set(s.items.map((n) => n.id));
          const now = Date.now();
          const fresh = orders.filter((o) => !known.has(o.id)).map((o) => ({ ...o, at: now, read: false }));
          return fresh.length ? { items: [...fresh, ...s.items].slice(0, LIMIT) } : s;
        }),
      markRead: (id) => set((s) => ({ items: s.items.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllRead: () => set((s) => ({ items: s.items.map((n) => (n.read ? n : { ...n, read: true })) })),
    }),
    { name: "drinkit-admin-notifications", version: 1 },
  ),
);
