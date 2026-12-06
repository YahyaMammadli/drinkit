"use client";

import { SnowflakeIcon } from "lucide-react";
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
  { left: "44%", len: 46, color: "#ff4d6d", delay: "0s" },
  { left: "56%", len: 86, color: "#ffd166", delay: "0.6s" },
  { left: "67%", len: 30, color: "#5be38a", delay: "1.1s" },
  { left: "84%", len: 64, color: "#6fd0ff", delay: "0.3s" },
  { left: "95%", len: 40, color: "#ff4d6d", delay: "0.9s" },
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
    return <p className="mt-8 text-3xl font-extrabold text-gold">{w.happy} 🎉</p>;
  }
  const units = ["d", "h", "m", "s"] as const;
  return (
    <div className="mt-9">
      <p className="mb-2.5 text-xs font-bold tracking-[0.6px] uppercase opacity-70">{w.countdown}</p>
      <div className="flex gap-2.5" role="timer" aria-live="off">
        {units.map((u) => (
          <div key={u} className="min-w-[68px] rounded-[18px] bg-white/12 px-3 py-2.5 text-center ring-1 ring-white/20 backdrop-blur-sm">
            <b className="block text-[28px] leading-none font-extrabold tabular-nums">
              {left ? String(left[u]).padStart(u === "d" ? 1 : 2, "0") : "––"}
            </b>
            <span className="text-[11px] font-semibold opacity-70">{w.units[u]}</span>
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
      {/* пар */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d="M0 40c-10-10 10-20 0-30s10-20 0-30"
          transform={`translate(${118 + i * 32} 70)`}
          fill="none"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="6"
          strokeLinecap="round"
          className="animate-steam"
          style={{ animationDelay: `${i * 0.9}s` }}
        />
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

/** Главный экран в зимней теме: ночное небо, игрушки на нитках, стакан в шапке и отсчёт до Нового года. */
export function WinterHero() {
  const { d } = useI18n();
  const w = d.winter;
  return (
    <section className="relative hidden overflow-hidden rounded-b-[48px] bg-[linear-gradient(160deg,#0d1650_0%,#1f2f9c_45%,#334cdb_100%)] text-white winter:block">
      {/* звёзды */}
      {STARS.map((s, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute animate-twinkle rounded-full bg-white"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
        />
      ))}
      {/* луна */}
      <div aria-hidden className="absolute -top-16 right-[12%] size-56 rounded-full bg-[radial-gradient(circle,rgba(255,240,200,0.35),transparent_65%)]" />
      {/* ёлочные игрушки на нитках */}
      {ORNAMENTS.map((o, i) => (
        <div key={i} aria-hidden className="absolute top-0 hidden animate-sway md:block" style={{ left: o.left, transformOrigin: "top center", animationDelay: o.delay }}>
          <div className="mx-auto w-px bg-white/40" style={{ height: o.len }} />
          <div className="mx-auto -mt-px h-2 w-3 rounded-t-sm bg-[#c9a24a]" />
          <div className="relative size-9 rounded-full shadow-[inset_-6px_-8px_0_rgba(0,0,0,0.18)]" style={{ background: o.color }}>
            <span className="absolute top-2 left-2 size-2.5 rounded-full bg-white/60" />
          </div>
        </div>
      ))}

      <div className="relative mx-auto grid max-w-[1280px] items-center gap-6 px-6 pt-20 pb-32 md:grid-cols-[1fr_340px] lg:px-16">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold ring-1 ring-white/25">
            <SnowflakeIcon className="size-4 text-[#bfe3ff]" /> {w.kicker}
          </span>
          <h1 className="mt-5 max-w-3xl text-5xl leading-[1.02] font-extrabold tracking-[-2px] md:text-[76px]">{w.heroTitle}</h1>
          <p className="mt-5 max-w-xl text-lg opacity-80">{w.heroText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#menu" className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 font-bold text-primary shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition-transform hover:-translate-y-0.5">
              <SnowflakeIcon className="size-4" /> {w.heroCta}
            </a>
          </div>
          <Countdown />
        </div>
        <div className="mx-auto hidden h-[360px] w-[300px] animate-float md:block">
          <CupArt />
        </div>
      </div>

      {/* сугроб по нижнему краю */}
      <svg aria-hidden viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full md:h-20">
        <path
          d="M0 60c90-30 170-34 260-10s170 30 270 4 190-44 300-20 180 34 280 10 220-30 330 0v46H0z"
          className="fill-white/95 dark:fill-[#202a48]"
        />
        <path d="M0 78c120-18 240-16 360-2s250 12 380-4 260-16 400 0 220 10 300 2v16H0z" className="fill-[#e3ecfd] dark:fill-[#18203a]" />
      </svg>
    </section>
  );
}
