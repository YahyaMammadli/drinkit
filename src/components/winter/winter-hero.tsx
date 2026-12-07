"use client";

import { SnowflakeIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

/** Псевдослучайные, но одинаковые на сервере и клиенте позиции звёзд. */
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

/** Время до ближайшего 1 января (по часам гостя). Первую неделю января — поздравление. */
function untilNewYear(now: Date) {
  if (now.getMonth() === 0 && now.getDate() <= 7) return null;
  const target = new Date(now.getFullYear() + 1, 0, 1);
  const s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function Countdown() {
  const { d } = useI18n();
  const w = d.winter;
  // время читаем только в браузере: на сервере страница пререндерится один раз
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
    return <p className="mt-8 text-3xl font-extrabold text-primary">{w.happy} 🎉</p>;
  }
  const units = ["d", "h", "m", "s"] as const;
  return (
    <div className="mt-9">
      <p className="mb-2.5 text-xs font-bold tracking-[0.6px] text-muted-foreground uppercase">{w.countdown}</p>
      <div className="flex gap-2.5" role="timer" aria-live="off">
        {units.map((u) => (
          <div key={u} className="min-w-[68px] rounded-[18px] bg-ice px-3 py-2.5 text-center">
            <b className="block text-[28px] leading-none font-extrabold text-primary tabular-nums">
              {left ? String(left[u]).padStart(u === "d" ? 1 : 2, "0") : "––"}
            </b>
            <span className="text-[11px] font-semibold text-muted-foreground">{w.units[u]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Стакан drinkit в новогодней шапке с паром. */
function CupArt() {
  return (
    <svg viewBox="0 0 300 360" className="h-full w-full drop-shadow-[0_30px_40px_rgba(5,10,60,0.45)]" aria-hidden>
      {/* пар: сдвиг на группе, иначе CSS-анимация перебьёт transform пути */}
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
      {/* стакан */}
      <path d="M78 150h144l-16 186a14 14 0 0 1-14 12H108a14 14 0 0 1-14-12z" fill="#ffffff" />
      <path d="M86 226h128l-6 68H92z" fill="#334cdb" />
      <circle cx="150" cy="260" r="17" fill="#ffffff" />
      <path d="M150 248v24M139.6 254l20.8 12M139.6 266l20.8-12" stroke="#334cdb" strokeWidth="3" strokeLinecap="round" />
      {/* крышка */}
      <rect x="66" y="128" width="168" height="26" rx="12" fill="#e7eefc" />
      <rect x="86" y="114" width="128" height="20" rx="10" fill="#d4def5" />
      {/* шапка Деда Мороза — покачивается */}
      <g className="animate-sway" style={{ transformOrigin: "150px 120px" }}>
        <path d="M92 118c10-46 44-80 92-78 22 1 40 14 50 34-18-8-34-4-42 10-6 12-4 26 0 34z" fill="#e5383b" />
        <path d="M92 118c10-46 44-80 92-78 8 0 16 2 22 5-40 0-70 30-84 73z" fill="#ff5a5f" />
        <rect x="80" y="108" width="140" height="26" rx="13" fill="#ffffff" />
        <circle cx="236" cy="82" r="16" fill="#ffffff" />
      </g>
    </svg>
  );
}

/** Ночная карточка справа: та же форма, что у ролика на обычной главной. */
function NightCard() {
  return (
    <div aria-hidden className="relative h-[440px] overflow-hidden rounded-[56px] bg-[linear-gradient(160deg,#0d1650_0%,#1f2f9c_50%,#334cdb_100%)] md:h-[520px] md:rounded-[80px]">
      {STARS.map((s, i) => (
        <span key={i} className="absolute animate-twinkle rounded-full bg-white"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }} />
      ))}
      <div className="absolute -top-16 right-[10%] size-56 rounded-full bg-[radial-gradient(circle,rgba(255,240,200,0.35),transparent_65%)]" />
      {/* ёлочные игрушки на нитках от верхнего края карточки */}
      {ORNAMENTS.map((o, i) => (
        <div key={i} className="absolute top-0 animate-sway" style={{ left: o.left, transformOrigin: "top center", animationDelay: o.delay }}>
          <div className="mx-auto w-px bg-white/40" style={{ height: o.len }} />
          <div className="mx-auto -mt-px h-2 w-3 rounded-t-sm bg-[#c9a24a]" />
          <div className="relative size-8 rounded-full shadow-[inset_-6px_-8px_0_rgba(0,0,0,0.18)]" style={{ background: o.color }}>
            <span className="absolute top-1.5 left-1.5 size-2 rounded-full bg-white/60" />
          </div>
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-12 mx-auto h-[300px] w-[250px] animate-float md:h-[340px] md:w-[284px]">
        <CupArt />
      </div>
      {/* сугроб по низу карточки */}
      <svg viewBox="0 0 400 70" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full">
        <path d="M0 34c40-18 80-20 120-6s80 16 130 0 100-22 150-4v46H0z" className="fill-white/95 dark:fill-[#dfe8ff]" />
        <path d="M0 52c60-12 120-10 180 0s140 8 220-6v24H0z" className="fill-[#e3ecfd] dark:fill-[#b9c8ef]" />
      </svg>
    </div>
  );
}

/**
 * Первый экран в зимней теме — та же раскладка, что у обычной главной: текст слева, карточка справа.
 * Про зимнее меню говорим, только когда оно включено в админке, иначе — просто зимний сезон.
 */
export function WinterHero({ winterMenu }: { winterMenu: boolean }) {
  const { d, href } = useI18n();
  const w = d.winter;
  return (
    <section className="hidden rounded-b-[48px] bg-card winter:block">
      <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-6 pt-12 pb-16 md:grid-cols-[1.05fr_1fr] lg:px-16 lg:pt-16 lg:pb-20">
        <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-700">
          <span className="inline-flex items-center gap-2 rounded-full bg-ice px-4 py-2 text-sm font-bold text-primary">
            <SnowflakeIcon className="size-4" /> {winterMenu ? w.kicker : w.seasonKicker}
          </span>
          <h1 className="mt-5 text-5xl leading-[1.05] font-extrabold tracking-[-2px] lg:text-[64px]">{w.heroTitle}</h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">{winterMenu ? w.heroText : w.seasonText}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href={href("/menu")} className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 font-bold text-white shadow-primary transition-transform hover:-translate-y-0.5">
              <SnowflakeIcon className="size-4" /> {winterMenu ? w.heroCta : d.common.openMenu}
            </Link>
            <a href="#how" className="rounded-full px-6 py-4 font-bold text-primary ring-2 ring-primary/25 transition-colors hover:bg-ice">
              {d.home.howLink}
            </a>
          </div>
          <Countdown />
        </div>
        <NightCard />
      </div>
    </section>
  );
}
