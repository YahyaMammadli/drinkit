"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SnowCap } from "@/components/winter/snow-cap";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { SectionTitle } from "./reveal";

/** Цвета слоёв по порядку вариантов в словаре (home.builder.bases / milks / tops). */
const BASE_COLORS = ["#5a3524", "#7da64a", "#7a4a33"];
const MILK_COLORS = [null, "#f1e6d4", "#e8d6b5", "#fbf6ec"];
const TOP_STYLES = [null, "foam", "caramel", "cinnamon"] as const;

function Choice({ label, options, value, onChange }: { label: string; options: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-semibold text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <button key={o} type="button" aria-pressed={value === i} onClick={() => onChange(i)}
            className={cn("rounded-full px-4 py-2.5 text-sm font-semibold transition-colors", value === i ? "bg-primary text-white" : "bg-background hover:bg-ice")}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Прозрачный стакан со слоями: основа, молоко и топпинг меняются плавно. */
function Glass({ base, milk, top }: { base: number; milk: number; top: number }) {
  const milkColor = MILK_COLORS[milk];
  const topStyle = TOP_STYLES[top];
  return (
    <div className="relative flex h-80 items-end justify-center">
      {/* пар над горячим напитком */}
      {/* сдвиг — на группе: CSS-анимация пара задаёт transform и перебила бы атрибут на самом пути */}
      <svg viewBox="0 0 120 70" className="absolute top-0 left-1/2 h-16 w-32 -translate-x-1/2 overflow-visible text-primary/35 dark:text-white/45" aria-hidden>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${34 + i * 26} 14)`}>
            <path d="M0 48c-8-8 8-14 0-24s8-14 0-24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
              className="animate-steam [transform-box:fill-box] [transform-origin:center_bottom]" style={{ animationDelay: `${i * 0.9}s` }} />
          </g>
        ))}
      </svg>
      <div className="relative h-60 w-40 overflow-hidden rounded-t-xl rounded-b-[52px] bg-white/50 ring-4 ring-white/80 dark:bg-white/10 dark:ring-white/20">
        <div className="absolute inset-x-0 bottom-0 flex flex-col-reverse">
          <div className="transition-all duration-700" style={{ height: milkColor ? 70 : 120, background: BASE_COLORS[base] }} />
          <div className="transition-all duration-700" style={{ height: milkColor ? 90 : 0, background: milkColor ?? "transparent" }} />
          <div className={cn("relative transition-all duration-700", topStyle === "foam" ? "h-10" : "h-0")}
            style={{ background: "#fffdf8", borderRadius: "40% 40% 0 0 / 30% 30% 0 0" }} />
        </div>
        {/* карамель стекает по стенкам */}
        <div className={cn("absolute inset-x-0 top-0 h-28 transition-opacity duration-700", topStyle === "caramel" ? "opacity-100" : "opacity-0")}
          style={{ background: "repeating-linear-gradient(100deg, transparent 0 16px, rgba(201,138,58,0.85) 16px 21px, transparent 21px 36px)", maskImage: "linear-gradient(to bottom, black, transparent)" }} />
        {/* корица посыпкой */}
        <div className={cn("absolute inset-x-0 transition-opacity duration-700", topStyle === "cinnamon" ? "opacity-100" : "opacity-0")}
          style={{ bottom: milkColor ? 152 : 112, height: 14, background: "radial-gradient(circle, #9b5a32 1.6px, transparent 2px) 0 0 / 11px 7px" }} />
        {/* блик на стекле */}
        <span aria-hidden className="absolute top-4 left-4 h-40 w-3 rounded-full bg-white/50" />
      </div>
    </div>
  );
}

/** Мини-конструктор напитка: только предпросмотр, настоящий выбор — в карточке позиции в меню. */
export function DrinkBuilder() {
  const { d, href } = useI18n();
  const b = d.home.builder;
  const [base, setBase] = useState(0);
  const [milk, setMilk] = useState(1);
  const [top, setTop] = useState(1);
  const recipe = [b.bases[base], milk > 0 && b.milks[milk], top > 0 && b.tops[top]].filter(Boolean).join(" · ");

  return (
    <section className="mx-auto w-full max-w-[1280px] px-6 py-10 lg:px-16">
      <div className="relative grid items-center gap-10 overflow-hidden rounded-[48px] bg-card p-8 md:grid-cols-[1fr_320px] md:p-14">
        <SnowCap seasonal className="h-6" />
        <div>
          <SectionTitle kicker={b.kicker} title={b.title} />
          <p className="mt-4 max-w-md text-muted-foreground">{b.text}</p>
          <div className="mt-8 flex flex-col gap-6">
            <Choice label={b.base} options={b.bases} value={base} onChange={setBase} />
            <Choice label={b.milk} options={b.milks} value={milk} onChange={setMilk} />
            <Choice label={b.top} options={b.tops} value={top} onChange={setTop} />
          </div>
        </div>
        <div className="flex flex-col items-center rounded-[40px] bg-ice px-6 pt-4 pb-8">
          <Glass base={base} milk={milk} top={top} />
          <p className="mt-5 min-h-12 text-center font-bold" aria-live="polite">{recipe}</p>
          <Link href={href("/menu")} className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-bold text-white transition-transform hover:-translate-y-0.5">
            {b.cta} <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
