import { BASE_CURRENCY } from "./types";

export const fractionDigits = (code: string) => (code === BASE_CURRENCY ? 0 : 2);

export function convertRub(rub: number, rate: number, code: string) {
  const f = 10 ** fractionDigits(code);
  return Math.round((rub / rate) * f) / f;
}

export function formatMoney(amount: number, code: string, locale: string) {
  const digits = fractionDigits(code);
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
  const symbol = new Intl.NumberFormat("en", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? code;
  return locale.startsWith("en") ? `${symbol}${number}` : `${number} ${symbol}`;
}
