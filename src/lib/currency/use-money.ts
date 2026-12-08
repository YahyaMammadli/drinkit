"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import { http } from "@/lib/http";
import { useHydrated } from "@/lib/use-hydrated";
import { usePrefs } from "@/stores/prefs";
import { convertRub, formatMoney } from "./convert";
import { BASE_CURRENCY, type CurrencyRate } from "./types";

let cache: Promise<CurrencyRate[]> | null = null;
const listeners = new Set<(r: CurrencyRate[]) => void>();
const loadRates = () =>
  (cache ??= http
    .get<{ currencies: CurrencyRate[] }>("/currencies")
    .then((r) => r.data.currencies)
    .catch(() => {
      cache = null;
      return [];
    }));

export function refreshRates() {
  cache = null;
  return loadRates().then((r) => {
    for (const l of listeners) l(r);
    return r;
  });
}

export function useCurrencies() {
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  useEffect(() => {
    let alive = true;
    void loadRates().then((r) => alive && setRates(r));
    listeners.add(setRates);
    return () => {
      alive = false;
      listeners.delete(setRates);
    };
  }, []);
  return rates;
}

export function useMoney() {
  const { intl } = useI18n();
  const hydrated = useHydrated();
  const selected = usePrefs((s) => s.currency);
  const rates = useCurrencies();

  return useMemo(() => {
    const cur = hydrated ? rates.find((r) => r.code === selected) : undefined;
    const code = cur?.code ?? BASE_CURRENCY;
    const rate = cur?.rate ?? 1;
    return {
      code,
      rate,
      convert: (rub: number) => convertRub(rub, rate, code),
      money: (rub: number) => formatMoney(convertRub(rub, rate, code), code, intl),
      rub: (rub: number) => formatMoney(rub, BASE_CURRENCY, intl),
      format: (amount: number, currency: string) => formatMoney(amount, currency, intl),
    };
  }, [hydrated, rates, selected, intl]);
}
