"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { applySeason, readSeason } from "@/lib/season";

type SeasonState = {
  /** Зимняя тема включена суперадмином (приходит из /api/site). */
  winter: boolean;
  /** Личные настройки гостя: можно выключить снег и снеговика. */
  snow: boolean;
  snowman: boolean;
  setWinter: (winter: boolean) => void;
  setSnow: (snow: boolean) => void;
  setSnowman: (snowman: boolean) => void;
};

export const useSeason = create<SeasonState>()(
  persist(
    (set) => ({
      winter: readSeason(),
      snow: true,
      snowman: true,
      setWinter: (winter) => {
        applySeason(winter);
        set({ winter });
      },
      setSnow: (snow) => set({ snow }),
      setSnowman: (snowman) => set({ snowman }),
    }),
    { name: "drinkit-winter", version: 1, partialize: (s) => ({ snow: s.snow, snowman: s.snowman }) },
  ),
);
