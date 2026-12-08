"use client";

import { ArrowRightIcon, SnowflakeIcon } from "lucide-react";
import Link from "next/link";
import { Photo, RoundBadge, WRAP } from "@/components/home/editorial";
import { PHOTOS } from "@/lib/site/photos";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

const STARS = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 37.7) % 100,
  top: (i * 23.3) % 62,
  size: 1 + ((i * 7) % 3),
  delay: (i % 7) * 0.45,
}));

const ORNAMENTS = [
  { left: "9%", len: 70, color: "#ff4d6d", delay: "0s" },
  { left: "22%", len: 34, color: "#ffd166", delay: "0.6s" },
  { left: "74%", len: 52, color: "#5be38a", delay: "1.1s" },
  { left: "87%", len: 96, color: "#6fd0ff", delay: "0.3s" },
];

const UNIT_MAX = { d: 365, h: 24, m: 60, s: 60 } as const;

const CORNERS = [
  "top-0 left-0 border-t-2 border-l-2",
  "top-0 right-0 border-t-2 border-r-2",
  "bottom-0 left-0 border-b-2 border-l-2",
  "bottom-0 right-0 border-b-2 border-r-2",
];

function untilNewYear(now: Date) {
  if (now.getMonth() === 0 && now.getDate() <= 7) return null;
  const target = new Date(now.getFullYear() + 1, 0, 1);
  const s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function Countdown() {
  const { d } = useI18n();
  const w = d.winter;
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const left = now ? untilNewYear(now) : undefined;
  if (left === null) {
    return <p className="mt-10 text-4xl font-extrabold tracking-[-0.04em] text-gold">{w.happy}</p>;
  }
  const units = ["d", "h", "m", "s"] as const;
  const target = now ? `01.01.${now.getFullYear() + 1}` : "––.––.––––";
  return (
    <div role="timer" aria-live="off"
      className="relative mt-12 max-w-[580px] overflow-hidden rounded-[4px] border border-white/15 bg-[#0a1240]/70 p-4 backdrop-blur-md sm:p-6">
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:14px_14px]" />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/4 animate-scan bg-gradient-to-b from-transparent via-[#6fd0ff]/10 to-transparent" />
      {CORNERS.map((c) => (
        <span key={c} aria-hidden className={`absolute size-3 border-gold ${c}`} />
      ))}
      <div className="relative flex items-center justify-between gap-4 text-[11px] font-bold tracking-[0.16em] uppercase">
        <p className="flex items-center gap-2 text-white/80">
          <span aria-hidden className="size-1.5 animate-blink rounded-full bg-berry shadow-[0_0_10px_#ff4d6d]" />
          {w.countdown}
        </p>
        <span className="text-white/45 tabular-nums">→ {target}</span>
      </div>
      <div className="relative mt-5 flex items-start gap-2 sm:gap-4">
        {units.map((u, i) => {
          const value = left ? String(left[u]).padStart(2, "0") : "––";
          const fill = left ? Math.min(100, (left[u] / UNIT_MAX[u]) * 100) : 0;
          return (
            <div key={u} className="contents">
              {i > 0 && (
                <span aria-hidden className="animate-blink pt-[0.1em] text-[clamp(1.75rem,5vw,3.25rem)] leading-none font-extrabold text-[#6fd0ff]/60">:</span>
              )}
              <div className="min-w-0 flex-1">
                <b className="flex overflow-hidden text-[clamp(2.1rem,6vw,3.75rem)] leading-none font-extrabold tracking-[-0.04em] text-white tabular-nums [text-shadow:0_0_28px_rgba(111,208,255,0.55)]">
                  {value.split("").map((ch, j) => (
                    <span key={`${j}-${ch}`} className="inline-block animate-tick">{ch}</span>
                  ))}
                </b>
                <span className="mt-2 block text-[10px] font-bold tracking-[0.14em] text-gold uppercase">{w.units[u]}</span>
                <span aria-hidden className="mt-3 block h-[3px] overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-gradient-to-r from-[#6fd0ff] to-white shadow-[0_0_8px_#6fd0ff] transition-[width] duration-700 ease-editorial"
                    style={{ width: `${fill}%` }} />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CupArt() {
  return (
    <svg viewBox="0 0 300 360" className="h-full w-full drop-shadow-[0_30px_40px_rgba(5,10,60,0.45)]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${118 + i * 32} 70)`}>
          <path
            d="M0 40c-10-10 10-20 0-30s10-20 0-30"
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="6"
            strokeLinecap="round"
            className="animate-steam [transform-box:fill-box] [transform-origin:center_bottom]"
            style={{ animationDelay: `${i * 0.9}s` }}
          />
        </g>
      ))}
      <path d="M78 150h144l-16 186a14 14 0 0 1-14 12H108a14 14 0 0 1-14-12z" fill="#ffffff" />
      <path d="M86 226h128l-6 68H92z" fill="#334cdb" />
      <circle cx="150" cy="260" r="17" fill="#ffffff" />
      <path d="M150 248v24M139.6 254l20.8 12M139.6 266l20.8-12" stroke="#334cdb" strokeWidth="3" strokeLinecap="round" />
      <rect x="66" y="128" width="168" height="26" rx="12" fill="#e7eefc" />
      <rect x="86" y="114" width="128" height="20" rx="10" fill="#d4def5" />
      <g className="animate-sway" style={{ transformOrigin: "150px 120px" }}>
        <path d="M92 118c10-46 44-80 92-78 22 1 40 14 50 34-18-8-34-4-42 10-6 12-4 26 0 34z" fill="#e5383b" />
        <path d="M92 118c10-46 44-80 92-78 8 0 16 2 22 5-40 0-70 30-84 73z" fill="#ff5a5f" />
        <rect x="80" y="108" width="140" height="26" rx="13" fill="#ffffff" />
        <circle cx="236" cy="82" r="16" fill="#ffffff" />
      </g>
    </svg>
  );
}

function Ornaments() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full">
      {STARS.map((st, i) => (
        <span key={i} className="absolute animate-twinkle rounded-full bg-white"
          style={{ left: `${st.left}%`, top: `${st.top * 0.7}%`, width: st.size, height: st.size, animationDelay: `${st.delay}s` }} />
      ))}
      {ORNAMENTS.map((o, i) => (
        <div key={i} className="absolute top-0 animate-sway max-md:hidden" style={{ left: o.left, transformOrigin: "top center", animationDelay: o.delay }}>
          <div className="mx-auto w-px bg-white/40" style={{ height: o.len + 40 }} />
          <div className="mx-auto -mt-px h-2 w-3 rounded-t-sm bg-[#c9a24a]" />
          <div className="relative size-9 rounded-full shadow-[inset_-6px_-8px_0_rgba(0,0,0,0.18)]" style={{ background: o.color }}>
            <span className="absolute top-1.5 left-1.5 size-2 rounded-full bg-white/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function WinterHero({ winterMenu }: { winterMenu: boolean }) {
  const { d, href } = useI18n();
  const w = d.winter;
  return (
    <section className="relative isolate hidden overflow-hidden bg-night text-white winter:block">
      <Photo src={PHOTOS.winterHero} alt={d.home.editorial.winterPhoto} sizes="100vw" className="absolute inset-0 -z-20" imgClassName="opacity-70" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#0d1650_0%,rgba(13,22,80,0.92)_38%,rgba(13,22,80,0.35)_75%,rgba(13,22,80,0.6)_100%)]" />
      <Ornaments />
      <div className={`${WRAP} relative grid min-h-[calc(100svh-72px)] items-end gap-10 pt-28 pb-14 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:pt-16`}>
        <div className="animate-in fade-in-0 slide-in-from-bottom-6 duration-1000">
          <p className="flex items-center gap-3 text-[11px] font-bold tracking-[0.16em] text-gold uppercase">
            <SnowflakeIcon className="size-4 animate-spin-slow" aria-hidden /> {winterMenu ? w.kicker : w.seasonKicker}
          </p>
          <h1 className="mt-6 text-[clamp(3rem,7.4vw,7.75rem)] leading-[0.9] font-extrabold tracking-[-0.055em] text-balance">{w.heroTitle}</h1>
          <p className="mt-8 max-w-md text-lg leading-relaxed text-white/80">{winterMenu ? w.heroText : w.seasonText}</p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href={href("/menu")}
              className="group inline-flex h-14 items-center gap-3 rounded-full bg-berry pr-2 pl-8 font-bold text-white shadow-[0_12px_32px_rgba(255,77,109,0.4)] transition-colors hover:bg-[#ff3358]">
              {winterMenu ? w.heroCta : d.common.openMenu}
              <span className="grid size-10 place-items-center rounded-full bg-white text-berry transition-transform duration-500 group-hover:rotate-[-45deg]">
                <ArrowRightIcon className="size-4" aria-hidden />
              </span>
            </Link>
            <a href="#how" className="link-sweep py-1 font-bold">{d.home.howLink}</a>
          </div>
          <Countdown />
        </div>
        <div className="relative hidden justify-self-center lg:block">
          <div className="h-[380px] w-[316px] animate-float"><CupArt /></div>
          <RoundBadge text={w.countdown} className="absolute -right-10 bottom-6 size-28 bg-gold text-night md:size-32">
            <SnowflakeIcon className="size-7" aria-hidden />
          </RoundBadge>
        </div>
      </div>
      <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-10 w-full">
        <path d="M0 22c40-14 80-16 120-4s80 12 130 0 100-18 150-4v26H0z" className="fill-background" />
      </svg>
    </section>
  );
}
