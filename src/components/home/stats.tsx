"use client";

import { useEffect, useRef, useState } from "react";
import { WinterSky } from "@/components/winter/winter-sky";
import { useI18n } from "@/i18n/client";
import { useInView } from "./reveal";

const DURATION = 1400;

/** Число «набегает» от нуля, когда блок появляется на экране. */
function CountUp({ value, start }: { value: number; start: boolean }) {
  const { intl } = useI18n();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / DURATION);
      setShown(Math.round(value * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [start, value]);
  return <>{shown.toLocaleString(intl)}</>;
}

/** Живые цифры из базы: позиции меню, кофейни, выданные заказы. */
export function Stats({ drinks, shops, orders }: { drinks: number; shops: number; orders: number }) {
  const { d, plural } = useI18n();
  const s = d.home.stats;
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, threshold: 0.4 });
  const items = [
    { value: drinks, label: plural(drinks, s.drinks) },
    { value: shops, label: plural(shops, s.shops) },
    { value: orders, label: plural(orders, s.orders) },
    { value: 5, label: s.minutes },
  ];

  return (
    <section className="mx-auto w-full max-w-[1280px] px-6 py-10 lg:px-16">
      <div ref={ref} className="relative grid grid-cols-2 gap-3 overflow-hidden rounded-[48px] bg-primary p-6 text-white md:grid-cols-4 md:p-10">
        <WinterSky />
        {items.map((it) => (
          <div key={it.label} className="relative rounded-[32px] bg-white/10 px-5 py-7 text-center">
            <b className="block text-5xl font-extrabold tracking-[-2px] tabular-nums md:text-6xl">
              <CountUp value={it.value} start={visible} />
            </b>
            <span className="mt-2 block text-sm font-semibold opacity-80">{it.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
