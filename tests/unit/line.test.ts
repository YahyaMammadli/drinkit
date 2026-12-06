import { describe, expect, it } from "vitest";
import { defaultSelection, priceLine } from "@/lib/menu/line";
import type { MenuProduct } from "@/lib/menu/types";

const latte: MenuProduct = {
  id: "p1",
  name: "Латте",
  description: "",
  imageUrl: null,
  badge: null,
  isAvailable: true,
  menu: "PERMANENT",
  sizes: [
    { id: "s", label: "S · 250 мл", price: 250 },
    { id: "m", label: "M · 350 мл", price: 300 },
  ],
  optionGroups: [
    {
      id: "milk", name: "Молоко", required: true, multiple: false,
      options: [{ id: "cow", name: "Обычное", priceDelta: 0 }, { id: "oat", name: "Овсяное", priceDelta: 60 }],
    },
    {
      id: "extra", name: "Добавки", required: false, multiple: true,
      options: [{ id: "syrup", name: "Сироп", priceDelta: 40 }, { id: "shot", name: "Шот", priceDelta: 50 }],
    },
  ],
};

describe("priceLine", () => {
  it("складывает цену размера и доплаты опций", () => {
    const r = priceLine(latte, { sizeId: "m", optionIds: ["oat", "syrup", "shot"] });
    expect(r).toMatchObject({ ok: true, sizeLabel: "M · 350 мл", unitPrice: 300 + 60 + 40 + 50 });
    if (r.ok) expect(r.options.map((o) => o.id)).toEqual(["oat", "syrup", "shot"]);
  });

  it("позиция на стопе недоступна", () => {
    expect(priceLine({ ...latte, isAvailable: false }, { sizeId: "s", optionIds: ["cow"] })).toEqual({
      ok: false,
      reason: { code: "unavailable", params: { name: "Латте" } },
    });
  });

  it("исчезнувший размер", () => {
    expect(priceLine(latte, { sizeId: "xl", optionIds: ["cow"] })).toMatchObject({ ok: false, reason: { code: "sizeGone" } });
  });

  it("обязательная группа без выбора", () => {
    expect(priceLine(latte, { sizeId: "s", optionIds: [] })).toMatchObject({
      ok: false,
      reason: { code: "requiredGroup", params: { group: "молоко" } },
    });
  });

  it("две опции в группе с одиночным выбором", () => {
    expect(priceLine(latte, { sizeId: "s", optionIds: ["cow", "oat"] })).toMatchObject({ ok: false, reason: { code: "singleGroup" } });
  });

  it("неизвестная опция — меню изменилось", () => {
    expect(priceLine(latte, { sizeId: "s", optionIds: ["cow", "ghost"] })).toMatchObject({ ok: false, reason: { code: "optionsChanged" } });
  });

  it("выбор по умолчанию проходит проверку", () => {
    const sel = defaultSelection(latte);
    expect(sel).toEqual({ sizeId: "s", optionIds: ["cow"] });
    expect(priceLine(latte, sel)).toMatchObject({ ok: true, unitPrice: 250 });
  });
});
