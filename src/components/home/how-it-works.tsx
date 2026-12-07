"use client";

import { PackageCheckIcon, SlidersHorizontalIcon, SmartphoneIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { SectionTitle, useInView } from "./reveal";

const ICONS = [SmartphoneIcon, SlidersHorizontalIcon, PackageCheckIcon];
const TINTS = ["bg-ice", "bg-peach", "bg-lime-soft"];
const STEP_MS = 3500;

/** Три шага заказа. Пока секция на экране, активный шаг сам переходит дальше; наведение или клик выбирают шаг. */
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

  return (
    <section id="how" ref={ref} className="mx-auto w-full max-w-[1280px] scroll-mt-6 px-6 py-20 lg:px-16">
      <SectionTitle kicker={how.kicker} title={how.title} />
      <div className="relative mt-12" onMouseLeave={() => setHold(false)}>
        {/* линия между шагами заполняется до активного */}
        <div aria-hidden className="absolute top-7 right-[16.6%] left-[16.6%] hidden h-0.5 bg-line md:block">
          <div className="h-full origin-left bg-primary transition-transform duration-700" style={{ transform: `scaleX(${active / (how.steps.length - 1)})` }} />
        </div>
        <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
          {how.steps.map((step, i) => {
            const Icon = ICONS[i];
            const on = i === active;
            return (
              <li key={step.title}>
                <button type="button" aria-pressed={on}
                  onMouseEnter={() => { setHold(true); setActive(i); }}
                  onFocus={() => { setHold(true); setActive(i); }}
                  onClick={() => { setHold(true); setActive(i); }}
                  className="group flex w-full flex-col items-center text-center">
                  <span className={cn("relative z-[1] grid size-14 place-items-center rounded-full text-lg font-extrabold ring-8 ring-background transition-colors duration-500", i <= active ? "bg-primary text-white" : "bg-card text-muted-foreground")}>
                    {i + 1}
                  </span>
                  <span className={cn("mt-6 flex w-full flex-col items-center rounded-[32px] p-7 transition-all duration-500", on ? "bg-card shadow-card md:-translate-y-2" : "bg-transparent")}>
                    <span className={cn("grid size-20 place-items-center rounded-[24px] transition-transform duration-500", TINTS[i], on && "scale-110 rotate-[-6deg]")}>
                      <Icon className="size-9 text-primary" aria-hidden />
                    </span>
                    <span className="mt-5 text-xl font-extrabold">{step.title}</span>
                    <span className="mt-2 max-w-xs text-sm text-muted-foreground">{step.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
