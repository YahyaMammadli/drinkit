import { describe, expect, it } from "vitest";
import { cardBrand, cardLabel, formatCardNumber, formatExpiry, isExpired, luhnValid, parseExpiry } from "@/lib/payments/card";

describe("алгоритм Луна", () => {
  it("принимает корректные тестовые номера", () => {
    for (const n of ["4242 4242 4242 4242", "5555555555554444", "2200 0000 0000 0004", "378282246310005", "4111-1111-1111-1111"]) {
      expect(luhnValid(n), n).toBe(true);
    }
  });

  it("отклоняет опечатку, буквы и неверную длину", () => {
    for (const n of ["4242 4242 4242 4241", "4242 4242 4242 424a", "4242", "0".repeat(20), ""]) {
      expect(luhnValid(n), n).toBe(false);
    }
  });
});

describe("карта", () => {
  it("платёжная система по первым цифрам", () => {
    expect(cardBrand("2200 1234")).toBe("MIR");
    expect(cardBrand("4242")).toBe("VISA");
    expect(cardBrand("5555")).toBe("MASTERCARD");
    expect(cardBrand("2221 00")).toBe("MASTERCARD");
    expect(cardBrand("3782")).toBe("AMEX");
    expect(cardBrand("6011")).toBe("UNKNOWN");
  });

  it("форматирование номера и срока", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatExpiry("1228")).toBe("12/28");
    expect(formatExpiry("1")).toBe("1");
    expect(cardLabel("VISA", "4242")).toBe("VISA •• 4242");
  });

  it("срок действия: до конца месяца на карте", () => {
    expect(parseExpiry("12/28")).toEqual({ month: 12, year: 2028 });
    expect(parseExpiry("13/28")).toBeNull();
    const now = new Date(2026, 11, 6);
    expect(isExpired(12, 2026, now)).toBe(false);
    expect(isExpired(11, 2026, now)).toBe(true);
    expect(isExpired(1, 2027, now)).toBe(false);
  });
});
