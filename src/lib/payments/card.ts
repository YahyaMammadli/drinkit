/**
 * Банковская карта: проверки, общие для формы и сервера.
 * Реального эквайринга пока нет — платёж-заглушка, номер проверяется только алгоритмом Луна.
 */

export const CARD_BRANDS = ["MIR", "VISA", "MASTERCARD", "AMEX", "UNKNOWN"] as const;
export type CardBrand = (typeof CARD_BRANDS)[number];

export const cardDigits = (value: string) => value.replace(/\D/g, "");

/** Алгоритм Луна: каждая вторая цифра справа удваивается, сумма должна делиться на 10. */
export function luhnValid(number: string): boolean {
  const digits = cardDigits(number);
  if (digits.length < 13 || digits.length > 19 || digits !== number.replace(/[\s-]/g, "")) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Платёжная система по первым цифрам. */
export function cardBrand(number: string): CardBrand {
  const n = cardDigits(number);
  const p4 = Number(n.slice(0, 4));
  const p2 = Number(n.slice(0, 2));
  if (p4 >= 2200 && p4 <= 2204) return "MIR";
  if (n.startsWith("4")) return "VISA";
  if ((p2 >= 51 && p2 <= 55) || (p4 >= 2221 && p4 <= 2720)) return "MASTERCARD";
  if (p2 === 34 || p2 === 37) return "AMEX";
  return "UNKNOWN";
}

/** «2200 1234 5678 9010» — группы по 4 (у American Express 4-6-5). */
export function formatCardNumber(value: string): string {
  const n = cardDigits(value).slice(0, 19);
  if (cardBrand(n) === "AMEX") return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)].filter(Boolean).join(" ");
  return n.replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** «MM/YY» → { month, year } (год полностью), иначе null. */
export function parseExpiry(value: string): { month: number; year: number } | null {
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const month = Number(m[1]);
  if (month < 1 || month > 12) return null;
  return { month, year: 2000 + Number(m[2]) };
}

/** Карта действует до конца месяца, указанного на ней. */
export const isExpired = (month: number, year: number, now = new Date()) =>
  year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);

/** «12» → «12/», «1228» → «12/28» — пока пользователь печатает. */
export function formatExpiry(value: string): string {
  const n = cardDigits(value).slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
}

export const BRAND_LABEL: Record<CardBrand, string> = { MIR: "МИР", VISA: "VISA", MASTERCARD: "Mastercard", AMEX: "AMEX", UNKNOWN: "" };

/** «VISA •• 4242» — для чека и админки. */
export const cardLabel = (brand: CardBrand | undefined, last4: string | undefined) =>
  [brand && BRAND_LABEL[brand], last4 && `•• ${last4}`].filter(Boolean).join(" ");
