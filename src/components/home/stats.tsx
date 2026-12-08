"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { WRAP } from "./editorial";
import { useInView } from "./reveal";

const DURATION = 1400;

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
    <section className={`${WRAP} pb-8`}>
      <div ref={ref} className="grid grid-cols-2 border-y border-line md:grid-cols-4">
        {items.map((it, i) => (
          <div key={it.label} className={`py-10 md:py-14 ${i % 2 === 0 ? "border-r border-line pr-6" : "pl-6"} md:border-r md:px-8 md:first:pl-0 md:last:border-r-0`}>
            <b className="block text-[clamp(3rem,6vw,5.5rem)] leading-none font-extrabold tracking-[-0.06em] tabular-nums">
              <CountUp value={it.value} start={visible} />
            </b>
            <span className="mt-3 block text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">{it.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
