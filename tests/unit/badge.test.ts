import { describe, expect, it } from "vitest";
import { NEW_PRODUCT_DAYS, newUntil, productBadge } from "@/lib/menu/badge";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-07T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * DAY);

describe("productBadge", () => {
  it("две недели после добавления — «Новинка», даже поверх «Хита»", () => {
    expect(productBadge({ badge: null, createdAt: ago(0) }, now)).toBe("NEW");
    expect(productBadge({ badge: "HIT", createdAt: ago(13.9) }, now)).toBe("NEW");
  });

  it("ровно через 14 дней пометка снимается, остаётся ручной бейдж", () => {
    expect(productBadge({ badge: null, createdAt: ago(NEW_PRODUCT_DAYS) }, now)).toBeNull();
    expect(productBadge({ badge: "HIT", createdAt: ago(30) }, now)).toBe("HIT");
  });

  it("newUntil — дата добавления плюс 14 дней", () => {
    expect(newUntil(ago(0)).toISOString()).toBe("2026-12-21T12:00:00.000Z");
  });
});
