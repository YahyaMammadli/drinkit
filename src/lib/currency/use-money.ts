"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import { http } from "@/lib/http";
import { useHydrated } from "@/lib/use-hydrated";
import { usePrefs } from "@/stores/prefs";
import { convertRub, formatMoney } from "./convert";
import { BASE_CURRENCY, type CurrencyRate } from "./types";

// Курсы грузим один раз на вкладку; refreshRates() перечитывает их и обновляет все useCurrencies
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

/**
 * Цены: в базе рубли, показываем и оформляем заказ в выбранной валюте по текущему курсу.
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
    const rate = cur?.rate ?? 1;
    return {
      code,
      rate,
      /** Рубли → сумма в выбранной валюте (так же считает сервер при оформлении) */
      convert: (rub: number) => convertRub(rub, rate, code),
      /** Цена в выбранной валюте */
      money: (rub: number) => formatMoney(convertRub(rub, rate, code), code, intl),
      /** Всегда в рублях — для выручки и аналитики */
      rub: (rub: number) => formatMoney(rub, BASE_CURRENCY, intl),
      /** Сумма в заданной валюте — для оформленных заказов */
      format: (amount: number, currency: string) => formatMoney(amount, currency, intl),
    };
  }, [hydrated, rates, selected, intl]);
}
