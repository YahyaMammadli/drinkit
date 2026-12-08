"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { DisplayTitle, SectionLabel, WRAP } from "./editorial";
import { PhoneReel } from "./phone-reel";
import { useInView } from "./reveal";

const STEP_MS = 3500;

export function HowItWorks() {
  const { d } = useI18n();
  const how = d.home.how;
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { threshold: 0.35 });
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (!visible || hold) return;
    const id = setInterval(() => setActive((a) => (a + 1) % how.steps.length), STEP_MS);
    return () => clearInterval(id);
  }, [visible, hold, how.steps.length]);

  const pick = (i: number) => {
    setHold(true);
    setActive(i);
  };

  return (
    <section id="how" ref={ref} className="grain scroll-mt-16 bg-coal py-24 text-white md:py-36 dark:bg-[#0b0d12] winter:bg-[#0a1240]">
      <div className={`${WRAP} grid gap-16 lg:grid-cols-[1.1fr_1fr] lg:gap-24`}>
        <div>
          <SectionLabel index={4} label={d.home.editorial.how.label} className="text-white" />
          <DisplayTitle className="mt-6">{how.title}</DisplayTitle>
          <ol className="mt-14 border-t border-white/15" onMouseLeave={() => setHold(false)}>
            {how.steps.map((step, i) => {
              const on = i === active;
              return (
                <li key={step.title} className="border-b border-white/15">
                  <button type="button" aria-pressed={on} onMouseEnter={() => pick(i)} onFocus={() => pick(i)} onClick={() => pick(i)}
                    className="group grid w-full grid-cols-[3.5rem_1fr] items-baseline gap-x-4 py-7 text-left md:grid-cols-[5rem_1fr]">
                    <span className={cn("text-sm font-bold tabular-nums transition-colors duration-500", on ? "text-lime winter:text-gold" : "text-white/40")}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className={cn("block text-2xl font-extrabold tracking-[-0.03em] transition-all duration-500 md:text-4xl", on ? "translate-x-0 text-white" : "text-white/45 group-hover:text-white/80")}>
                        {step.title}
                      </span>
                      <span className={cn("grid transition-all duration-500", on ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                        <span className="overflow-hidden text-white/70 md:text-lg">{step.text}</span>
                      </span>
                    </span>
                  </button>
                  <span aria-hidden className="block h-px origin-left bg-lime transition-transform duration-[3500ms] ease-linear winter:bg-gold"
                    style={{ transform: `scaleX(${on && visible && !hold ? 1 : 0})`, transitionDuration: on && visible && !hold ? `${STEP_MS}ms` : "0ms" }} />
                </li>
              );
            })}
          </ol>
        </div>
        <PhoneReel />
      </div>
    </section>
  );
}
