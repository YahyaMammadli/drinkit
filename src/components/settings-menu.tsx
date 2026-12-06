"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_LABEL, rememberLocale, type Locale } from "@/i18n/config";
import { useCurrencies } from "@/lib/currency/use-money";
import { THEMES } from "@/lib/theme";
import { useHydrated } from "@/lib/use-hydrated";
import { usePrefs } from "@/stores/prefs";
import { useSeason } from "@/stores/season";

/** Язык, валюта и тема — в одном выпадающем меню. */
export function SettingsMenu({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { d, locale } = useI18n();
  const hydrated = useHydrated();
  const { currency, theme, setCurrency, setTheme } = usePrefs();
  const currencies = useCurrencies();
  const season = useSeason();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function switchLocale(next: Locale) {
    rememberLocale(next);
    const rest = window.location.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");
    // Полная загрузка: при смене языка React перерисовал бы корневой layout на клиенте вместе со скриптом темы в <head>
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- нужна именно полная загрузка
    window.location.assign(`/${next}${rest}${window.location.search}${window.location.hash}`);
  }

  const pill = (on: boolean) =>
    `rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${on ? "bg-primary text-white" : "bg-mist text-ink hover:bg-ice"}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={d.settings.title}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${tone === "light" ? "bg-white/15 text-white hover:bg-white/25" : "bg-surface text-ink shadow-card"}`}
      >
        <span aria-hidden>⚙</span>
        <span className="uppercase">{locale}</span>
        {hydrated && <span className="opacity-70">· {currency}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 flex w-72 flex-col gap-4 rounded-[20px] bg-surface p-4 text-ink shadow-card ring-1 ring-line">
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-muted-foreground uppercase">{d.settings.language}</legend>
            <div className="flex flex-wrap gap-1.5">
              {LOCALES.map((l) => (
                <button key={l} type="button" lang={l} onClick={() => switchLocale(l)} className={pill(l === locale)} aria-pressed={l === locale}>
                  {LOCALE_LABEL[l]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-muted-foreground uppercase">{d.settings.currency}</legend>
            <div className="flex flex-wrap gap-1.5">
              {(currencies.length ? currencies : [{ code: "RUB", symbol: "₽" }]).map((c) => (
                <button key={c.code} type="button" onClick={() => setCurrency(c.code)} className={pill(hydrated && c.code === currency)} aria-pressed={c.code === currency}>
                  {c.symbol} {c.code}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-xs font-bold text-muted-foreground uppercase">{d.settings.theme}</legend>
            <div className="flex flex-wrap gap-1.5">
              {THEMES.map((th) => (
                <button key={th} type="button" onClick={() => setTheme(th)} className={pill(hydrated && th === theme)} aria-pressed={th === theme}>
                  {th === "light" ? "☀ " : th === "dark" ? "☾ " : "◐ "}
                  {d.settings[th]}
                </button>
              ))}
            </div>
          </fieldset>
          {hydrated && season.winter && (
            <fieldset>
              <legend className="mb-2 text-xs font-bold text-muted-foreground uppercase">{d.settings.winter}</legend>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => season.setSnow(!season.snow)} className={pill(season.snow)} aria-pressed={season.snow}>
                  ❄ {d.settings.snow}
                </button>
                <button type="button" onClick={() => season.setSnowman(!season.snowman)} className={pill(season.snowman)} aria-pressed={season.snowman}>
                  ☃ {d.settings.snowman}
                </button>
              </div>
            </fieldset>
          )}
        </div>
      )}
    </div>
  );
}
