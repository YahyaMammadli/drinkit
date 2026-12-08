"use client";

import { CheckIcon, CoffeeIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useInView } from "./reveal";

const SCENES = 3;
const TINTS = ["bg-pink", "bg-peach", "bg-lime-soft"];
const enter = "animate-in fade-in-0 slide-in-from-bottom-3 fill-mode-backwards duration-500";

function Screen({ scene }: { scene: number }) {
  const { d } = useI18n();
  const p = d.home.phone;

  if (scene === 0) {
    return (
      <div className="flex h-full flex-col gap-2.5 p-4">
        <b className={cn("text-lg", enter)}>{p.menu}</b>
        {p.items.map((name, i) => (
          <div key={name} style={{ animationDelay: `${150 + i * 150}ms` }}
            className={cn("flex items-center gap-3 rounded-2xl bg-card p-2.5 shadow-sm", enter, i === 0 && "ring-2 ring-primary")}>
            <span className={cn("grid size-10 place-items-center rounded-xl", TINTS[i])}><CoffeeIcon className="size-5 text-ink/60" /></span>
            <span className="flex-1 text-sm font-bold">{name}</span>
            <span className="grid size-7 place-items-center rounded-full bg-primary text-base text-white">+</span>
          </div>
        ))}
      </div>
    );
  }

  if (scene === 1) {
    return (
      <div className="flex h-full flex-col p-4">
        <b className={cn("text-lg", enter)}>{p.items[0]}</b>
        <span className={cn("text-xs text-muted-foreground", enter)}>{p.custom}</span>
        <div className="my-3 flex flex-1 items-end justify-center rounded-2xl bg-ice pb-3">
          <div className="relative h-24 w-16 overflow-hidden rounded-t-md rounded-b-[18px] bg-white/80 ring-2 ring-white">
            <div className="absolute inset-x-0 bottom-0 h-full animate-in slide-in-from-bottom-full duration-1000 fill-mode-backwards bg-[linear-gradient(to_top,#6b3f2a_0_38%,#e9d8bf_38%_82%,#fff_82%)]" />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {p.chips.map((chip, i) => (
            <span key={chip} style={{ animationDelay: `${400 + i * 350}ms` }}
              className={cn("rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white", enter)}>
              {chip}
            </span>
          ))}
        </div>
        <span style={{ animationDelay: "1500ms" }} className={cn("mt-3 rounded-full bg-primary py-2 text-center text-xs font-bold text-white", enter)}>{p.add}</span>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-lime text-coal animate-in zoom-in-50 duration-500">
        <CheckIcon className="size-8" strokeWidth={3} />
      </span>
      <b style={{ animationDelay: "200ms" }} className={cn("mt-2 text-2xl", enter)}>{p.ready}</b>
      <span style={{ animationDelay: "350ms" }} className={cn("text-sm font-bold text-primary", enter)}>{p.order}</span>
      <span style={{ animationDelay: "500ms" }} className={cn("text-xs text-muted-foreground", enter)}>{p.slot}</span>
    </div>
  );
}

export function PhoneReel() {
  const { d } = useI18n();
  const p = d.home.phone;
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { threshold: 0.3 });
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = visible && !paused;

  return (
    <div ref={ref} role="group" aria-label={p.label}
      className="grain relative flex h-[480px] items-center justify-center overflow-hidden rounded-[6px] bg-primary md:h-[560px] winter:bg-night">
      <span aria-hidden className="absolute -right-24 -bottom-24 size-80 rounded-full border border-white/20" />
      <span aria-hidden className="absolute -right-10 -bottom-10 size-52 rounded-full border border-white/20" />

      <div className="absolute inset-x-10 top-7 flex gap-2 md:inset-x-16">
        {Array.from({ length: SCENES }, (_, i) => (
          <button key={i} type="button" onClick={() => setScene(i)} aria-label={`${i + 1} / ${SCENES}`} aria-current={i === scene || undefined}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30">
            <span key={i === scene ? `on-${scene}` : "off"}
              onAnimationEnd={() => setScene((s) => (s + 1) % SCENES)}
              style={{ animationPlayState: running ? "running" : "paused" }}
              className={cn("block h-full origin-left rounded-full bg-white", i < scene ? "scale-x-100" : i === scene ? "animate-progress" : "scale-x-0")} />
          </button>
        ))}
      </div>

      <div className="relative h-[340px] w-[188px] rotate-[-4deg] rounded-[38px] bg-coal p-2 shadow-[0_40px_80px_rgba(5,10,60,0.45)] transition-transform duration-500 hover:rotate-0 md:h-[400px] md:w-[220px]">
        <span aria-hidden className="absolute top-3.5 left-1/2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-coal" />
        <div className="h-full overflow-hidden rounded-[30px] bg-background pt-6 text-foreground">
          <Screen key={scene} scene={scene} />
        </div>
      </div>

      <button type="button" onClick={() => setPaused((v) => !v)} aria-label={paused ? p.play : p.pause}
        className="absolute right-6 bottom-6 grid size-11 place-items-center rounded-full bg-white/20 text-white backdrop-blur transition-colors hover:bg-white/30">
        {paused ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
      </button>
    </div>
  );
}
