"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AdminNotification = {
  id: string;
  number: number;
  shop: string;
  total: number;
  amount?: number;
  currency?: string;
  at: number;
  read: boolean;
};

const LIMIT = 50;

type State = {
  items: AdminNotification[];
  add: (orders: Omit<AdminNotification, "at" | "read">[]) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
};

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
