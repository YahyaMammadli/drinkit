"use client";

import { SnowflakeIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SettingsMenu } from "@/components/settings-menu";
import { Logo } from "@/components/ui/logo";
import { Garland } from "@/components/winter/garland";
import { SnowCap } from "@/components/winter/snow-cap";
import { useI18n } from "@/i18n/client";

type Props = {
  title: string;
  text: string;
  tag?: string;
  aside?: ReactNode;
  topLink?: ReactNode;
  children: ReactNode;
};

/** Псевдослучайные, но одинаковые на сервере и клиенте позиции звёзд зимней панели. */
const STARS = Array.from({ length: 26 }, (_, i) => ({ left: (i * 37.7) % 100, top: (i * 23.3) % 70, size: 1 + ((i * 7) % 3), delay: (i % 7) * 0.45 }));
const ORNAMENTS = [
  { left: "62%", len: 54, color: "#ff4d6d", delay: "0s" },
  { left: "74%", len: 92, color: "#ffd166", delay: "0.5s" },
  { left: "86%", len: 38, color: "#5be38a", delay: "1s" },
];

/** Зимнее убранство синей панели: ночное небо, звёзды, игрушки на нитках и сугроб. Видно только в зимней теме. */
function WinterDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden winter:block">
      <div className="absolute inset-0 bg-[linear-gradient(165deg,#0d1650_0%,#1f2f9c_50%,#334cdb_100%)]" />
      <div className="absolute -top-20 right-[8%] size-64 rounded-full bg-[radial-gradient(circle,rgba(255,240,200,0.3),transparent_65%)]" />
      {STARS.map((st, i) => (
        <span key={i} className="absolute animate-twinkle rounded-full bg-white" style={{ left: `${st.left}%`, top: `${st.top}%`, width: st.size, height: st.size, animationDelay: `${st.delay}s` }} />
      ))}
      {ORNAMENTS.map((o, i) => (
        <div key={i} className="absolute top-0 animate-sway" style={{ left: o.left, transformOrigin: "top center", animationDelay: o.delay }}>
          <div className="mx-auto w-px bg-white/40" style={{ height: o.len }} />
          <div className="mx-auto -mt-px h-2 w-3 rounded-t-sm bg-[#c9a24a]" />
          <div className="relative size-9 rounded-full shadow-[inset_-6px_-8px_0_rgba(0,0,0,0.18)]" style={{ background: o.color }}>
            <span className="absolute top-2 left-2 size-2.5 rounded-full bg-white/60" />
          </div>
        </div>
      ))}
      <svg viewBox="0 0 560 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-24 w-full">
        <path d="M0 50c60-26 120-28 190-8s130 22 200 2 120-30 170-10v56H0z" className="fill-white/95 dark:fill-[#202a48]" />
        <path d="M0 72c90-14 180-12 270-2s190 8 290-6v26H0z" className="fill-[#e3ecfd] dark:fill-[#18203a]" />
      </svg>
    </div>
  );
}

/** Новогодняя шапка на стакане: покачивается. */
function SantaHat() {
  return (
    <svg aria-hidden viewBox="0 0 160 90" className="absolute right-[42px] bottom-[188px] z-[1] hidden w-[146px] animate-sway winter:block" style={{ transformOrigin: "50% 90%" }}>
      <path d="M20 78C30 36 64 6 112 8c20 1 34 12 40 30-16-6-30-2-36 10-5 10-3 22 0 30z" fill="#e5383b" />
      <path d="M20 78C30 36 64 6 112 8c7 0 14 2 19 5-36 1-62 28-76 65z" fill="#ff5a5f" />
      <rect x="8" y="68" width="144" height="20" rx="10" fill="#ffffff" />
      <circle cx="146" cy="40" r="13" fill="#ffffff" />
    </svg>
  );
}

/** Сплит-экран авторизации: синяя панель слева, карточка формы справа (макеты 09–14). Зимой — новогоднее оформление. */
export function AuthShell({ title, text, tag, aside, topLink, children }: Props) {
  return (
    <div className="flex min-h-screen bg-mist winter:bg-transparent">
      <aside className="relative hidden w-[560px] shrink-0 flex-col overflow-hidden bg-primary px-14 py-12 text-white lg:flex">
        <WinterDecor />
        <Garland className="absolute inset-x-0 top-0 z-[2]" />
        <div className="relative z-[1]">
          <Logo light />
        </div>
        <h1 className="relative z-[1] mt-24 text-[56px] leading-[1.02] font-extrabold tracking-[-1.5px]">{title}</h1>
        <p className="relative z-[1] mt-[18px] max-w-[400px] text-[17px] leading-[1.45] opacity-75">{text}</p>
        <div className="relative z-[1]">{aside}</div>
        <div className="absolute -right-[90px] -bottom-[90px] size-[300px] rounded-full bg-primary-soft winter:hidden" />
        <SantaHat />
        <div className="absolute right-[60px] bottom-[50px] z-[1] h-40 w-[110px] overflow-hidden rounded-[28px] bg-white">
          <div className="mt-11 h-12 bg-[#E7F1FF]" />
        </div>
        {tag && (
          <div className="absolute right-[170px] bottom-[170px] z-[1] flex -rotate-[8deg] items-center gap-1.5 rounded-full bg-lime px-3.5 py-2 text-[13px] font-extrabold text-coal">
            <SnowflakeIcon aria-hidden className="hidden size-3.5 winter:block" />
            {tag}
          </div>
        )}
      </aside>

      <main className="relative flex flex-1 items-center justify-center px-4 py-20">
        <Garland className="absolute inset-x-0 top-0" />
        <div className="absolute top-6 right-6 flex items-center gap-4 lg:top-8 lg:right-10">
          {topLink && <div className="hidden text-sm text-muted-foreground lg:block">{topLink}</div>}
          <SettingsMenu tone="dark" withCurrency={false} />
        </div>
        <div className="absolute top-6 left-6 lg:hidden">
          <Logo />
        </div>
        <div className="relative flex w-full max-w-[460px] flex-col gap-3.5 overflow-hidden rounded-[28px] bg-surface p-8 shadow-card winter:pt-11 sm:p-10 sm:winter:pt-12">
          <SnowCap seasonal />
          {children}
        </div>
      </main>
    </div>
  );
}

const PERK_ICONS = ["⚡", "↻", "★"];
export function Perks({ items, icons = PERK_ICONS }: { items: string[]; icons?: string[] }) {
  return (
    <div className="mt-10 flex flex-col gap-3.5">
      {items.map((label, i) => (
        <div key={label} className="flex items-center gap-3.5 text-base font-semibold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">{icons[i]}</span>
          {label}
        </div>
      ))}
    </div>
  );
}

export function Steps({ current }: { current: 1 | 2 | 3 }) {
  const { d } = useI18n();
  return (
    <div className="mt-10 flex gap-2.5">
      {d.auth.steps.map((s, i) => {
        const n = i + 1;
        const on = n === current;
        return (
          <div key={s} className={`flex items-center gap-2 text-sm font-semibold ${on ? "" : "opacity-60"}`}>
            <b className={`flex size-[26px] items-center justify-center rounded-full text-xs ${on ? "bg-white text-primary" : "bg-white/20"}`}>
              {n < current ? "✓" : n}
            </b>
            {s}
          </div>
        );
      })}
    </div>
  );
}
