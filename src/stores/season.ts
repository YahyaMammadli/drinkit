"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { applySeason, readSeason, readSeasons, rememberSeasons } from "@/lib/season";

type Modes = { site: boolean; admin: boolean };

type SeasonState = {
  /** Зимняя тема сайта и админки — включает суперадмин (приходят из /api/site). */
  modes: Modes;
  /** Открыта ли сейчас админка. */
  inAdmin: boolean;
  /** Действующее значение для текущего раздела. */
  winter: boolean;
  /** Личные настройки: можно выключить снег и снеговика. */
  snow: boolean;
  snowman: boolean;
  setModes: (modes: Partial<Modes>) => void;
  setInAdmin: (inAdmin: boolean) => void;
  setSnow: (snow: boolean) => void;
  setSnowman: (snowman: boolean) => void;
};

const effective = (modes: Modes, inAdmin: boolean) => (inAdmin ? modes.admin : modes.site);

export const useSeason = create<SeasonState>()(
  persist(
    (set, get) => ({
      modes: typeof window === "undefined" ? { site: false, admin: false } : readSeasons(),
      inAdmin: false,
      winter: readSeason(),
      snow: true,
      snowman: true,
      setModes: (patch) => {
        const modes = { ...get().modes, ...patch };
        rememberSeasons(modes);
        const winter = effective(modes, get().inAdmin);
        applySeason(winter);
        set({ modes, winter });
      },
      setInAdmin: (inAdmin) => {
        const winter = effective(get().modes, inAdmin);
        applySeason(winter);
        set({ inAdmin, winter });
      },
      setSnow: (snow) => set({ snow }),
      setSnowman: (snowman) => set({ snowman }),
    }),
    { name: "drinkit-winter", version: 1, partialize: (s) => ({ snow: s.snow, snowman: s.snowman }) },
  ),
);
