"use client";

import { GlobeIcon, MonitorIcon, MoonIcon, SnowflakeIcon, SunIcon, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_LABEL, rememberLocale, type Locale } from "@/i18n/config";
import { useCurrencies } from "@/lib/currency/use-money";
import { THEMES, type ThemePref } from "@/lib/theme";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/stores/prefs";
import { useSeason } from "@/stores/season";

type Tone = "light" | "dark";

const THEME_ICONS: Record<ThemePref, LucideIcon> = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon,
};
const FALLBACK_CURRENCIES = [{ code: "RUB", symbol: "₽" }];

/** Кнопка-пилюля в шапке: на синем фоне сайта — полупрозрачная, на светлом — карточка. */
const pillClass = (tone: Tone) =>
  cn(
    // на телефоне без стрелки и с узкими полями — в шапке рядом корзина и профиль
    "h-9 gap-1.5 rounded-full border-0 px-3 text-sm font-semibold max-sm:px-2.5 [&_svg]:text-current max-sm:[&>svg:last-child]:hidden",
    tone === "light"
      ? "bg-white/15 text-white hover:bg-white/25 dark:bg-white/15 dark:hover:bg-white/25 [&_svg]:opacity-80"
      : "bg-surface text-ink shadow-card hover:bg-surface dark:bg-surface dark:hover:bg-mist",
  );

/** Один компактный выпадающий список: в кнопке — короткое значение, в списке — полные названия. */
function PrefSelect<T extends string>({
  tone,
  label,
  value,
  onChange,
  short,
  options,
}: {
  tone: Tone;
  label: string;
  value: T | "";
  onChange: (v: T) => void;
  short: ReactNode;
  options: { value: T; label: ReactNode }[];
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger aria-label={label} title={label} className={pillClass(tone)}>
        <SelectValue>{short}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="end" className="min-w-44 rounded-[14px] p-1">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="rounded-[10px] py-2 pl-2.5 font-medium">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Язык, валюта и тема — отдельными списками; зимой рядом появляются зимние эффекты.
 * withCurrency={false} — там, где цен нет (вход и регистрация).
 */
export function SettingsMenu({ tone = "light", withCurrency = true }: { tone?: Tone; withCurrency?: boolean }) {
  const { d, locale } = useI18n();
  const router = useRouter();
  const s = d.settings;
  const hydrated = useHydrated();
  const { currency, theme, setCurrency, setTheme } = usePrefs();
  const currencies = useCurrencies();
  const list = currencies.length ? currencies : FALLBACK_CURRENCIES;
  const season = useSeason();
  // До гидратации валюта и тема из localStorage неизвестны — не рисуем чужое значение
  const cur = hydrated ? (list.find((c) => c.code === currency) ?? list[0]) : null;
  const ThemeIcon = THEME_ICONS[hydrated ? theme : "system"];

  function switchLocale(next: Locale) {
    if (next === locale) return;
    rememberLocale(next);
    const rest = window.location.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "");
    router.replace(`/${next}${rest}${window.location.search}${window.location.hash}`, { scroll: false });
  }

  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      <PrefSelect
        tone={tone}
        label={s.language}
        value={locale}
        onChange={switchLocale}
        short={
          <>
            <GlobeIcon className="size-4 max-sm:hidden" aria-hidden />
            <span className="uppercase">{locale}</span>
          </>
        }
        options={LOCALES.map((l) => ({
          value: l,
          label: <span lang={l}>{LOCALE_LABEL[l]}</span>,
        }))}
      />
      {withCurrency && (
        <PrefSelect
          tone={tone}
          label={s.currency}
          value={cur?.code ?? ""}
          onChange={setCurrency}
          short={
            cur ? (
              <>
                <span>{cur.symbol}</span>
                <span className="max-sm:hidden">{cur.code}</span>
              </>
            ) : (
              <span className="w-6" />
            )
          }
          options={list.map((c) => ({
            value: c.code,
            label: (
              <>
                <span className="w-5 text-center">{c.symbol}</span>
                {c.code}
              </>
            ),
          }))}
        />
      )}
      <PrefSelect
        tone={tone}
        label={s.theme}
        value={hydrated ? theme : ""}
        onChange={setTheme}
        short={<ThemeIcon className="size-4" aria-hidden />}
        options={THEMES.map((th) => {
          const Icon = THEME_ICONS[th];
          return {
            value: th,
            label: (
              <>
                <Icon className="size-4" aria-hidden />
                {s[th]}
              </>
            ),
          };
        })}
      />
      {hydrated && season.winter && (
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={s.winter} title={s.winter} className={cn("flex items-center px-2.5", pillClass(tone))}>
            {/* в обёртке: на телефоне pillClass прячет последнюю svg (стрелку), а стрелки тут нет */}
            <span className="grid place-items-center">
              <SnowflakeIcon className="size-4" aria-hidden />
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44 rounded-[14px] p-1">
            <DropdownMenuCheckboxItem
              checked={season.snow}
              onCheckedChange={season.setSnow}
              onSelect={(e) => e.preventDefault()}
              className="rounded-[10px] py-2 pl-2.5 font-medium"
            >
              ❄ {s.snow}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={season.snowman}
              onCheckedChange={season.setSnowman}
              onSelect={(e) => e.preventDefault()}
              className="rounded-[10px] py-2 pl-2.5 font-medium"
            >
              ☃ {s.snowman}
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
