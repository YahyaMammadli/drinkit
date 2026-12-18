import { describe, expect, it } from "vitest";
import { DRINKIT_MENU } from "../../prisma/menu-data";
import { productPhoto } from "../../prisma/menu-photos";

describe("productPhoto", () => {
  it("находит фото для каждой позиции меню", () => {
    const missing = DRINKIT_MENU.filter((item) => !productPhoto(item.nameEn)).map((item) => item.nameEn);
    expect(missing).toEqual([]);
  });

  it("сначала выбирает более точное фото", () => {
    expect(productPhoto("Iced matcha latte")).not.toBe(productPhoto("Matcha cappuccino"));
    expect(productPhoto("Cappuccino with cheese foam")).not.toBe(productPhoto("Cappuccino"));
    expect(productPhoto("Spiced Sumatra Gayo filter")).toBe(productPhoto("Sumatra Gayo filter"));
  });

  it("возвращает ссылку Unsplash или null", () => {
    expect(productPhoto("Latte")).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
    expect(productPhoto("Something else")).toBeNull();
  });
});
