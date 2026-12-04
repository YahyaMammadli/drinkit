"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { THEME_KEY, applyTheme, readThemePref, type ThemePref } from "@/lib/theme";

type PrefsState = {
  currency: string;
  theme: ThemePref;
  setCurrency: (code: string) => void;
  setTheme: (theme: ThemePref) => void;
};

/** Валюта отображения (localStorage) и тема (отдельный ключ — его читает скрипт в <head>). */
export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      currency: "RUB",
      theme: typeof window === "undefined" ? "system" : readThemePref(),
      setCurrency: (currency) => set({ currency }),
      setTheme: (theme) => {
        localStorage.setItem(THEME_KEY, theme);
        applyTheme(theme);
        set({ theme });
      },
    }),
    { name: "drinkit-prefs", version: 1, partialize: (s) => ({ currency: s.currency }) },
  ),
);
