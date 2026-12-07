import { BASE_CURRENCY } from "./types";

/** Рубли — целыми, остальные валюты — с копейками (центами, гяпиками). */
export const fractionDigits = (code: string) => (code === BASE_CURRENCY ? 0 : 2);

/**
 * Рубли → валюта по курсу (сколько рублей стоит единица валюты), с округлением до копеек.
 * Один и тот же расчёт на сайте и на сервере — гость видит ровно ту сумму, что попадёт в заказ.
 */
export function convertRub(rub: number, rate: number, code: string) {
  const f = 10 ** fractionDigits(code);
  return Math.round((rub / rate) * f) / f;
}

/**
 * Сумма со знаком валюты. Место знака задаём сами (в английском — перед числом, иначе — после):
 * данные Intl в Node и в браузере расходятся (например, в az), и без этого страница не гидрируется.
 */
export function formatMoney(amount: number, code: string, locale: string) {
  const digits = fractionDigits(code);
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
  const symbol = new Intl.NumberFormat("en", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? code;
  return locale.startsWith("en") ? `${symbol}${number}` : `${number} ${symbol}`;
}
