"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import { http } from "@/lib/http";
import { useHydrated } from "@/lib/use-hydrated";
import { usePrefs } from "@/stores/prefs";
import { BASE_CURRENCY, type CurrencyRate } from "./types";

// Курсы грузим один раз на вкладку
let cache: Promise<CurrencyRate[]> | null = null;
const loadRates = () =>
  (cache ??= http
    .get<{ currencies: CurrencyRate[] }>("/currencies")
    .then((r) => r.data.currencies)
    .catch(() => {
      cache = null;
      return [];
    }));

export function useCurrencies() {
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  useEffect(() => {
    let alive = true;
    void loadRates().then((r) => alive && setRates(r));
    return () => {
      alive = false;
    };
  }, []);
  return rates;
}

/**
 * Форматирование цены: суммы всегда в рублях, показываем в выбранной валюте по курсу.
 * До гидратации и загрузки курсов — в рублях (совпадает с серверной разметкой).
 */
export function useMoney() {
  const { intl } = useI18n();
  const hydrated = useHydrated();
  const selected = usePrefs((s) => s.currency);
  const rates = useCurrencies();

  return useMemo(() => {
    const cur = hydrated ? rates.find((r) => r.code === selected) : undefined;
    const code = cur?.code ?? BASE_CURRENCY;
    const isBase = code === BASE_CURRENCY;
    const fmt = (value: number, c: string) =>
      new Intl.NumberFormat(intl, {
        style: "currency",
        currency: c,
        currencyDisplay: "narrowSymbol",
        maximumFractionDigits: c === BASE_CURRENCY ? 0 : 2,
        minimumFractionDigits: c === BASE_CURRENCY ? 0 : 2,
      }).format(value);
    return {
      code,
      isBase,
      /** Цена в выбранной валюте (≈ если не рубли) */
      money: (rub: number) => (isBase || !cur ? fmt(rub, BASE_CURRENCY) : `≈ ${fmt(rub / cur.rate, code)}`),
      /** Всегда в рублях — сумма к оплате */
      rub: (rub: number) => fmt(rub, BASE_CURRENCY),
    };
  }, [hydrated, rates, selected, intl]);
}
