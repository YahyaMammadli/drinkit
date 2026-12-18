import { describe, expect, it } from "vitest";
import { localName, localShop, localSize } from "@/lib/menu/localize";

describe("localSize", () => {
  it("переводит единицы измерения", () => {
    expect(localSize("S · 250 мл", "en")).toBe("S · 250 ml");
    expect(localSize("1 шт", "en")).toBe("1 pc");
    expect(localSize("1 шт", "az")).toBe("1 əd.");
    expect(localSize("0,5 л", "az")).toBe("0,5 l");
  });

  it("не трогает русский и слова, где единица — часть слова", () => {
    expect(localSize("S · 250 мл", "ru")).toBe("S · 250 мл");
    expect(localSize("Большой", "en")).toBe("Большой");
  });
});

describe("localShop", () => {
  const shop = {
    id: "1", acceptsOrders: true,
    name: "drinkit на Тверской", nameEn: "drinkit Tverskaya", nameAz: "",
    address: "Москва, ул. Тверская, 7", addressEn: "Moscow, 7 Tverskaya St", addressAz: "Moskva, Tverskaya küç., 7",
    openingHours: "08:00–22:00", openingHoursEn: "", openingHoursAz: "",
  };

  it("берёт перевод, а без него — русский вариант", () => {
    expect(localShop(shop, "en")).toEqual({
      id: "1", acceptsOrders: true, name: "drinkit Tverskaya", address: "Moscow, 7 Tverskaya St", openingHours: "08:00–22:00",
    });
    expect(localShop(shop, "az").name).toBe("drinkit на Тверской");
    expect(localShop(shop, "ru").address).toBe("Москва, ул. Тверская, 7");
  });
});

describe("localName", () => {
  it("подходит для опций", () => {
    expect(localName({ name: "Овсяное", nameEn: "Oat", nameAz: "Yulaf" }, "az")).toBe("Yulaf");
  });
});
