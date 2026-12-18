"use client";

import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Popover } from "radix-ui";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";
import { INTL_LOCALE, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";

const DEFAULT_COUNTRY: Record<Locale, CountryCode> = { ru: "RU", en: "GB", az: "AZ" };

const flag = (code: string) => String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

type Country = { code: CountryCode; dial: string; name: string };

function useCountries(locale: Locale): Country[] {
  return useMemo(() => {
    const names = new Intl.DisplayNames([INTL_LOCALE[locale]], { type: "region" });
    return getCountries()
      .map((code) => ({ code, dial: getCountryCallingCode(code), name: names.of(code) ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name, INTL_LOCALE[locale]));
  }, [locale]);
}

function formatNational(country: CountryCode, digits: string) {
  if (!digits) return "";
  const prefix = `+${getCountryCallingCode(country)} `;
  const full = new AsYouType().input(`${prefix.trim()}${digits}`);
  return full.startsWith(prefix) ? full.slice(prefix.length) : digits;
}

function nationalDigits(country: CountryCode, text: string) {
  const digits = text.replace(/\D/g, "");
  return parsePhoneNumberFromString(digits, country)?.nationalNumber ?? digits;
}

function splitValue(value: string, fallback: CountryCode) {
  if (!value) return { country: fallback, national: "" };
  const typer = new AsYouType();
  typer.input(value);
  const country = typer.getCountry() ?? fallback;
  const dial = getCountryCallingCode(country);
  const digits = value.replace(/\D/g, "");
  const rest = digits.startsWith(dial) ? digits.slice(dial.length) : digits;
  return { country, national: formatNational(country, rest) };
}

type Props = {
  label: ReactNode;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  className?: string;
};

export function PhoneField({ label, name, value, onChange, error, className = "" }: Props) {
  const { d, locale } = useI18n();
  const r = d.auth.register;
  const countries = useCountries(locale);
  const [{ country, national }, setState] = useState(() => splitValue(value, DEFAULT_COUNTRY[locale]));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const picked = useRef(false);
  const listId = useId();
  const dial = getCountryCallingCode(country);

  const found = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return countries;
    return countries.filter((c) => c.name.toLowerCase().includes(q) || c.dial.startsWith(q) || c.code.toLowerCase() === q);
  }, [countries, query]);

  function apply(nextCountry: CountryCode, digits: string) {
    setState({ country: nextCountry, national: formatNational(nextCountry, digits) });
    onChange(digits ? `+${getCountryCallingCode(nextCountry)}${digits}` : "");
  }

  function onType(text: string) {
    if (text.trim().startsWith("+")) {
      const next = splitValue(text, country);
      apply(next.country, next.national.replace(/\D/g, ""));
      return;
    }
    let digits = nationalDigits(country, text);
    const removedSeparator = text.length < national.length && formatNational(country, digits) === national;
    if (removedSeparator) digits = digits.slice(0, -1);
    apply(country, digits);
  }

  function pick(code: CountryCode) {
    apply(code, national.replace(/\D/g, ""));
    setOpen(false);
    setQuery("");
    picked.current = true;
  }

  const placeholder = useMemo(() => {
    const sample: Partial<Record<CountryCode, string>> = { RU: "912 345 67 89", AZ: "50 123 45 67", GB: "7400 123456" };
    return sample[country] ?? "";
  }, [country]);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={name} className="text-[13px] font-semibold text-label">
        {label}
      </label>
      <div
        className={`flex min-w-0 items-stretch rounded-[14px] border-[1.5px] transition-colors focus-within:border-primary focus-within:bg-surface ${
          error ? "border-[#FF5A5A] bg-danger-soft" : "border-transparent bg-mist"
        }`}
      >
        <Popover.Root open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}>
          <Popover.Trigger
            type="button"
            aria-label={`${r.country}: ${countries.find((c) => c.code === country)?.name ?? country} +${dial}`}
            className="flex shrink-0 items-center gap-1 rounded-l-[13px] pl-3 pr-2 text-[15px] font-semibold text-ink outline-none hover:bg-ink/5 focus-visible:bg-ink/5"
          >
            <span aria-hidden className="text-lg leading-none">{flag(country)}</span>
            <span>+{dial}</span>
            <ChevronDownIcon aria-hidden className="size-4 text-muted-foreground" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={6}
              onOpenAutoFocus={(e) => e.preventDefault()}
              onCloseAutoFocus={(e) => {
                if (!picked.current) return;
                picked.current = false;
                e.preventDefault();
                inputRef.current?.focus();
              }}
              className="z-50 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-line bg-surface shadow-xl"
            >
              <div className="flex items-center gap-2 border-b border-line px-3">
                <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && found[0]) {
                      e.preventDefault();
                      pick(found[0].code);
                    }
                  }}
                  placeholder={r.countrySearch}
                  aria-label={r.countrySearch}
                  aria-controls={listId}
                  className="w-full bg-transparent py-3 text-[15px] text-ink outline-none placeholder:text-faint"
                />
              </div>
              <ul id={listId} role="listbox" aria-label={r.country} className="max-h-72 overflow-y-auto p-1.5">
                {found.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted-foreground">{r.countryEmpty}</li>}
                {found.map((c) => (
                  <li key={c.code} role="option" aria-selected={c.code === country}>
                    <button
                      type="button"
                      onClick={() => pick(c.code)}
                      className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-sm text-ink hover:bg-mist focus-visible:bg-mist focus-visible:outline-none"
                    >
                      <span aria-hidden className="text-lg leading-none">{flag(c.code)}</span>
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <span className="text-muted-foreground">+{c.dial}</span>
                      {c.code === country && <CheckIcon aria-hidden className="size-4 text-primary" />}
                    </button>
                  </li>
                ))}
              </ul>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <input
          ref={inputRef}
          id={name}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          value={national}
          onChange={(e) => onType(e.target.value)}
          className="w-full min-w-0 bg-transparent py-[13px] pr-4 pl-1 text-[15px] text-ink outline-none placeholder:text-faint"
        />
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
