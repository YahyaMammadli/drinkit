"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isAdminPath } from "@/lib/season";
import { useHydrated } from "@/lib/use-hydrated";
import { useSeason } from "@/stores/season";
import { Snowfall } from "./snowfall";
import { Snowman } from "./snowman";

/** Узнаёт у сервера, включена ли зимняя тема на сайте и в админке (последние значения уже применил скрипт в <head>). */
export function SeasonSync() {
  const setModes = useSeason((s) => s.setModes);
  useEffect(() => {
    let alive = true;
    fetch("/api/site", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { winterMode?: boolean; adminWinterMode?: boolean } | null) => {
        if (alive && data) setModes({ site: Boolean(data.winterMode), admin: Boolean(data.adminWinterMode) });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [setModes]);
  return null;
}

/**
 * Снег и снеговик. Раздел (сайт или админка) определяем по адресу — у каждого своя тема.
 * В админке снега меньше, а снеговика нет — он мешал бы работать.
 */
export function WinterEffects() {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const admin = isAdminPath(pathname);
  const setInAdmin = useSeason((s) => s.setInAdmin);
  const { winter, snow, snowman } = useSeason();

  useEffect(() => setInAdmin(admin), [admin, setInAdmin]);

  if (!hydrated || !winter) return null;
  return (
    <>
      {snow && <Snowfall density={admin ? 0.4 : 1} />}
      {snowman && !admin && <Snowman />}
    </>
  );
}
