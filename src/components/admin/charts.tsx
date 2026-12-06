"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export type Bar = { key: string; label: string; value: number; /** Строки подсказки при наведении */ tip: string[] };

/**
 * Столбчатая диаграмма одного ряда: тонкие столбцы фирменного цвета от общей нулевой линии,
 * скруглённые сверху, с зазором 2px. Подсказка — при наведении и фокусе с клавиатуры.
 * Подписи оси X — не на каждом столбце, чтобы не слипались.
 */
export function BarChart({
  bars,
  height = 220,
  format,
  ariaLabel,
  labelEvery,
}: {
  bars: Bar[];
  height?: number;
  format: (v: number) => string;
  ariaLabel: string;
  labelEvery?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...bars.map((b) => b.value), 0);
  const step = labelEvery ?? Math.max(1, Math.ceil(bars.length / 10));
  const active = hover === null ? null : bars[hover];

  return (
    <figure aria-label={ariaLabel} className="relative flex flex-col gap-2">
      <div className="relative" style={{ height }}>
        {/* Линии сетки: верх (максимум) и середина — приглушённые */}
        {[1, 0.5].map((f) => (
          <div key={f} aria-hidden className="absolute inset-x-0 border-t border-dashed border-border" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -top-2.5 left-0 bg-card pr-1.5 text-[11px] text-faint tabular-nums">{format(Math.round(max * f))}</span>
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 border-t border-border" aria-hidden />

        <div className="absolute inset-0 flex items-end gap-[2px] pl-12">
          {bars.map((b, i) => {
            const pct = max ? (b.value / max) * 100 : 0;
            return (
              <button
                key={b.key}
                type="button"
                aria-label={[b.label, ...b.tip].join(", ")}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                // Зона наведения — во всю высоту колонки, не только по самому столбцу
                className="group relative flex h-full min-w-0 flex-1 items-end outline-none"
              >
                <span
                  className={cn(
                    "block w-full rounded-t-[4px] bg-primary transition-[opacity,height] duration-300 winter:bg-[linear-gradient(180deg,#6fa8ff,var(--color-primary))]",
                    hover !== null && hover !== i && "opacity-45",
                    b.value > 0 && "min-h-[3px]",
                  )}
                  style={{ height: `${pct}%` }}
                />
                <span className="absolute inset-0 rounded-[6px] ring-primary/40 group-focus-visible:ring-2" />
              </button>
            );
          })}
        </div>

        {active && hover !== null && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-[12px] bg-coal px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg"
            style={{
              left: `calc(3rem + (100% - 3rem) * ${(hover + 0.5) / bars.length})`,
              bottom: `calc(${max ? (active.value / max) * 100 : 0}% + 10px)`,
            }}
          >
            <b className="block text-[13px]">{active.label}</b>
            {active.tip.map((t) => <span key={t} className="block opacity-80">{t}</span>)}
          </div>
        )}
      </div>
      <div aria-hidden className="flex gap-[2px] pl-12 text-[11px] text-faint">
        {bars.map((b, i) => (
          <span key={b.key} className="min-w-0 flex-1 text-center whitespace-nowrap tabular-nums">
            {i % step === 0 ? b.label : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Горизонтальные полосы для рейтингов: подпись и значение текстом, длина полосы — доля от лидера. */
export function RankBars({ rows }: { rows: { key: string; label: string; value: number; display: string; sub?: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  return (
    <ol className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <li key={r.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">
              <span className="mr-2 text-xs font-bold text-faint tabular-nums">{i + 1}</span>
              <b className="font-semibold">{r.label}</b>
              {r.sub && <span className="ml-2 text-xs text-muted-foreground">{r.sub}</span>}
            </span>
            <span className="shrink-0 font-bold tabular-nums">{r.display}</span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${max ? Math.max(2, (r.value / max) * 100) : 0}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Переключатель-«таблетки» (период, вид графика, фильтр). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex rounded-full bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
            value === o.value ? "bg-primary text-white" : "text-muted-foreground hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
