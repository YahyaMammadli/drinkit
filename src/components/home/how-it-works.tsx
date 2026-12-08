"use client";

import { CheckIcon, CoffeeIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { DisplayTitle, SectionLabel, WRAP } from "./editorial";
import { useInView } from "./reveal";

const STEP_MS = 3800;
const STOPS = ["16.666%", "50%", "83.333%"];
const DEVICE = "rounded-[14px] border-[6px] border-[#2b2f3a] shadow-[0_24px_60px_rgba(0,0,0,0.5)]";

function Cup({ name, glow }: { name?: string; glow?: boolean }) {
  return (
    <svg viewBox="0 0 64 92" aria-hidden
      className={cn("h-[92px] w-16", glow && "drop-shadow-[0_0_18px_rgba(216,243,106,0.55)] winter:drop-shadow-[0_0_18px_rgba(255,209,102,0.55)]")}>
      <rect x="6" y="4" width="52" height="9" rx="3" fill="#e9ecf3" />
      <rect x="10" y="0" width="44" height="7" rx="3" fill="#d5dae6" />
      <path d="M9 13h46l-6 76a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill="#ffffff" />
      {name ? (
        <>
          <path d="M11.5 40h41l-2 26h-37z" className="fill-primary" />
          <text x="32" y="57" textAnchor="middle" fontSize={name.length > 5 ? 8 : 9.5} fontWeight="800" fill="#ffffff">{name.toUpperCase()}</text>
        </>
      ) : (
        <path d="M11.5 40h41l-2 26h-37z" fill="#c9cfdc" />
      )}
    </svg>
  );
}

function Kiosk({ on }: { on: boolean }) {
  const { d } = useI18n();
  const k = d.home.how.scene.kiosk;
  return (
    <div className="flex flex-col items-center">
      <div className={cn(DEVICE, "w-[214px] bg-[#f4f6fb] p-3.5 text-left text-ink")}>
        <p className="text-[9px] font-bold tracking-[0.14em] text-[#6b7280] uppercase">{k.title}</p>
        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[6px] bg-primary/10 text-primary"><CoffeeIcon className="size-4" /></span>
          <span className="leading-tight">
            <b className="block text-[13px] text-[#1b1f2a]">{k.item}</b>
            <span className="text-[10px] text-[#6b7280]">{k.options}</span>
          </span>
        </div>
        <span className="relative mt-3.5 grid h-8 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">
          {k.pay}
          {on && (
            <>
              <span className="absolute top-1/2 left-[64%] size-7 -translate-1/2 animate-ping rounded-full bg-white/70" />
              <span className="absolute top-1/2 left-[64%] size-4 -translate-1/2 rounded-full border-2 border-white bg-white/40" />
            </>
          )}
        </span>
      </div>
      <span className="h-10 w-3 bg-[#2b2f3a]" />
      <span className="h-2 w-24 rounded-full bg-[#2b2f3a]" />
    </div>
  );
}

function Barista({ on, stage }: { on: boolean; stage: number }) {
  const { d } = useI18n();
  const s = d.home.how.scene;
  return (
    <div className="[perspective:700px]">
      <div className={cn(DEVICE, "w-[244px] origin-bottom bg-[#11141c] p-3 text-left [transform:rotateX(14deg)]")}>
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-bold tracking-[0.14em] text-white/50 uppercase">{s.barista.title}</p>
          <span className="size-1.5 animate-blink rounded-full bg-lime winter:bg-gold" />
        </div>
        <div className="mt-2.5 space-y-1.5">
          {stage >= 1 && (
            <div className={cn("rounded-[4px] border-l-2 border-lime bg-lime/10 px-2.5 py-2 winter:border-gold winter:bg-gold/10",
              on && "animate-in fade-in-0 slide-in-from-left-4 duration-500")}>
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-white">
                <span>{s.order} · {s.kiosk.item}</span>
                <span className="text-white/60">{s.name}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-lime winter:bg-gold"
                    style={on ? { animation: `grow ${STEP_MS - 300}ms linear forwards` } : { width: "100%" }} />
                </span>
                <span className="text-[9px] font-bold text-lime uppercase winter:text-gold">
                  {on ? s.barista.status : <CheckIcon className="size-3" />}
                </span>
              </div>
            </div>
          )}
          {s.barista.queue.map((q, i) => (
            <div key={q} className="rounded-[4px] bg-white/[0.04] px-2.5 py-2 text-[11px] font-semibold text-white/40">
              №{48 + i} · {q}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Shelf({ ready }: { ready: boolean }) {
  const { d } = useI18n();
  const s = d.home.how.scene;
  return (
    <div className="flex w-[250px] flex-col items-center">
      <div className={cn("mb-5 flex h-9 items-center rounded-[4px] border border-white/10 bg-[#11141c] px-3 font-mono text-xs font-bold tracking-[0.12em] uppercase transition-colors duration-500",
        ready ? "text-lime [text-shadow:0_0_12px_rgba(216,243,106,0.7)] winter:text-gold winter:[text-shadow:0_0_12px_rgba(255,209,102,0.7)]" : "text-white/30")}>
        {ready ? `${s.shelf.ready} · ${s.order}` : "— · —"}
      </div>
      <div className="flex items-end gap-4">
        <span className="opacity-40"><Cup /></span>
        <span className="grid h-[92px] w-16 place-items-end justify-center">
          {ready ? (
            <span className="animate-in fade-in-0 slide-in-from-top-6 duration-700"><Cup name={s.name} glow /></span>
          ) : (
            <span className="h-[80px] w-12 rounded-b-[10px] border-2 border-dashed border-white/20" />
          )}
        </span>
        <span className="opacity-40"><Cup /></span>
      </div>
      <span className={cn("h-2 w-full rounded-full transition-colors duration-500",
        ready ? "bg-lime/70 shadow-[0_0_24px_rgba(216,243,106,0.45)] winter:bg-gold/70" : "bg-white/20")} />
      <div className="flex w-[85%] justify-between">
        <span className="h-8 w-1.5 bg-white/15" />
        <span className="h-8 w-1.5 bg-white/15" />
      </div>
    </div>
  );
}

export function HowItWorks() {
  const { d } = useI18n();
  const how = d.home.how;
  const s = how.scene;
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { threshold: 0.3 });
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

  const devices = [s.kiosk.device, s.barista.device, s.shelf.device];
  const scenes = [<Kiosk key="k" on={active === 0} />, <Barista key="b" on={active === 1} stage={active} />, <Shelf key="s" ready={active === 2} />];

  return (
    <section id="how" ref={ref} className="grain scroll-mt-16 bg-coal py-24 text-white md:py-36 dark:bg-[#0b0d12] winter:bg-[#0a1240]">
      <div className={WRAP}>
        <div className="grid items-end gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <SectionLabel index={4} label={d.home.editorial.how.label} className="text-white" />
            <DisplayTitle className="mt-6">{how.title}</DisplayTitle>
          </div>
          <p className="max-w-md text-lg leading-relaxed text-white/65 lg:justify-self-end">{how.text}</p>
        </div>

        <div role="group" aria-label={s.label} onMouseLeave={() => setHold(false)}
          className="relative mt-14 rounded-[6px] border border-white/10 bg-white/[0.03] p-5 sm:p-8 lg:mt-20 lg:p-10">
          <div aria-hidden className="relative mb-10 hidden h-8 md:block">
            <span className="absolute inset-x-[16.666%] top-1/2 h-px bg-white/15" />
            <span className="absolute top-1/2 left-[16.666%] h-px bg-lime transition-[width] duration-700 ease-editorial winter:bg-gold"
              style={{ width: `${active * 33.333}%` }} />
            {STOPS.map((left, i) => (
              <span key={left} style={{ left }}
                className={cn("absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 transition-colors duration-500",
                  i <= active ? "border-lime bg-lime winter:border-gold winter:bg-gold" : "border-white/30 bg-coal winter:bg-[#0a1240]")} />
            ))}
            <span style={{ left: STOPS[active] }}
              className="absolute top-1/2 z-10 inline-flex h-8 -translate-1/2 items-center gap-1.5 rounded-full bg-lime px-3.5 text-xs font-extrabold whitespace-nowrap text-coal shadow-[0_0_30px_rgba(216,243,106,0.45)] transition-[left] duration-700 ease-editorial winter:bg-gold winter:shadow-[0_0_30px_rgba(255,209,102,0.45)]">
              <CoffeeIcon className="size-3.5" /> {s.order} · {s.name}
            </span>
          </div>

          <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
            {how.steps.map((step, i) => {
              const on = i === active;
              return (
                <li key={step.title}>
                  <button type="button" aria-pressed={on} onMouseEnter={() => pick(i)} onFocus={() => pick(i)} onClick={() => pick(i)}
                    className={cn("w-full text-left transition-opacity duration-500", on ? "opacity-100" : "opacity-50 hover:opacity-80")}>
                    <span className={cn("relative grid h-[250px] place-items-center overflow-hidden rounded-[4px] border transition-colors duration-500 sm:h-[280px]",
                      on ? "border-lime/40 bg-white/[0.06] winter:border-gold/40" : "border-white/5 bg-white/[0.02]")}>
                      <span aria-hidden className="absolute top-3 left-4 text-[10px] font-bold tracking-[0.14em] text-white/40 uppercase">{devices[i]}</span>
                      <span aria-hidden key={on ? "on" : "off"} className={cn("mt-4", on && "animate-in fade-in-0 zoom-in-95 duration-500")}>{scenes[i]}</span>
                    </span>
                    <span className="mt-6 grid grid-cols-[2.5rem_1fr] gap-x-2">
                      <span className={cn("pt-1.5 text-sm font-bold tabular-nums transition-colors", on ? "text-lime winter:text-gold" : "text-white/40")}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>
                        <span className="block text-2xl font-extrabold tracking-[-0.03em] md:text-[1.75rem]">{step.title}</span>
                        <span className="mt-2 block leading-relaxed text-white/65">{step.text}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <ul className="mt-10 flex flex-wrap gap-x-10 gap-y-3 text-sm font-bold text-white/80">
          {s.facts.map((f) => (
            <li key={f} className="flex items-center gap-2.5">
              <span aria-hidden className="size-1.5 rounded-full bg-lime winter:bg-gold" /> {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
