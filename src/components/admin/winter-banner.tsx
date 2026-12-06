"use client";

import { SnowflakeIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

const ORNAMENTS = ["#ff4d6d", "#ffd166", "#5be38a", "#6fd0ff", "#ff4d6d"];

/** Дней до 1 января; в первую неделю января — null (поздравляем). */
function daysToNewYear(now: Date) {
  if (now.getMonth() === 0 && now.getDate() <= 7) return null;
  const target = new Date(now.getFullYear() + 1, 0, 1);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Праздничная плашка над контентом админки — видна только с зимним оформлением админки. */
export function AdminWinterBanner({ name }: { name?: string | null }) {
  const { d, t } = useI18n();
  const w = d.admin.winterBanner;
  // дату читаем только в браузере: страница пререндерится один раз
  const [days, setDays] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    const tick = () => setDays(daysToNewYear(new Date()));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60 * 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  return (
    <div className="relative hidden overflow-hidden rounded-[20px] bg-[linear-gradient(120deg,#0d1650_0%,#1f2f9c_55%,#334cdb_100%)] px-5 py-4 text-white winter:flex">
      {/* звёзды */}
      {Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute size-[3px] animate-twinkle rounded-full bg-white"
          style={{ left: `${(i * 23 + 7) % 100}%`, top: `${(i * 37) % 90}%`, animationDelay: `${(i % 6) * 0.4}s` }}
        />
      ))}
      {/* игрушки на нитках справа */}
      <div aria-hidden className="absolute top-0 right-6 hidden gap-5 sm:flex">
        {ORNAMENTS.map((c, i) => (
          <div key={i} className="flex animate-sway flex-col items-center" style={{ transformOrigin: "top center", animationDelay: `${i * 0.35}s` }}>
            <span className="w-px bg-white/40" style={{ height: 10 + ((i * 13) % 26) }} />
            <span className="h-1.5 w-2 rounded-t-sm bg-[#c9a24a]" />
            <span className="size-5 rounded-full shadow-[inset_-3px_-4px_0_rgba(0,0,0,0.18)]" style={{ background: c }} />
          </div>
        ))}
      </div>
      <div className="relative flex items-center gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
          <SnowflakeIcon className="size-5 animate-[spin_12s_linear_infinite] text-[#bfe3ff]" aria-hidden />
        </span>
        <div>
          <b className="block text-[17px] font-extrabold">{days === null ? w.happy : t(w.greeting, { name: name ?? "" })}</b>
          <span className="text-sm opacity-80">
            {w.text}
            {typeof days === "number" && <> · <b className="font-bold text-[#ffd166]">{t(w.countdown, { days })}</b></>}
          </span>
        </div>
      </div>
    </div>
  );
}
