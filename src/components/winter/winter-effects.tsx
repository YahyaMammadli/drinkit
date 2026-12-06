"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { useSeason } from "@/stores/season";
import { Snowfall } from "./snowfall";
import { Snowman } from "./snowman";

/** Узнаёт у сервера, включена ли зимняя тема (последнее значение уже применил скрипт в <head>). */
export function SeasonSync() {
  const setWinter = useSeason((s) => s.setWinter);
  useEffect(() => {
    let alive = true;
    fetch("/api/site", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { winterMode?: boolean } | null) => {
        if (alive && data) setWinter(Boolean(data.winterMode));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [setWinter]);
  return null;
}

/** Снег и снеговик. В админке снега меньше, а снеговика нет — он мешал бы работать. */
export function WinterEffects() {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const { winter, snow, snowman } = useSeason();
  if (!hydrated || !winter) return null;
  const admin = /^\/[a-z]{2}\/admin(\/|$)/.test(pathname);
  return (
    <>
      {snow && <Snowfall density={admin ? 0.35 : 1} />}
      {snowman && !admin && <Snowman />}
    </>
  );
}
