import { describe, expect, it } from "vitest";
import { buildAnalytics, dayKey, delta, periodRange, totals, type AnalyticsOrder } from "@/lib/admin/analytics-core";
import { csvCell, toCsv } from "@/lib/admin/csv";
import { analyticsQuerySchema, historyQuerySchema } from "@/lib/validation/insights";

const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 15);
const order = (o: Partial<AnalyticsOrder>): AnalyticsOrder => ({
  createdAt: at(6, 9),
  total: 300,
  status: "COMPLETED",
  userId: "u1",
  shopId: "s1",
  items: [{ productName: "Латте", unitPrice: 300, quantity: 1 }],
  ...o,
});

describe("аналитика", () => {
  it("период — последние N дней включая сегодня, и столько же до них", () => {
    const { from, prevFrom } = periodRange(7, new Date(2026, 11, 6, 18));
    expect(dayKey(from)).toBe("2026-11-30");
    expect(dayKey(prevFrom)).toBe("2026-11-23");
  });

  it("итоги не считают отменённые, кроме доли отмен", () => {
    const t = totals([order({}), order({ total: 500, userId: "u2" }), order({ status: "CANCELLED", total: 1000 })]);
    expect(t).toEqual({ orders: 2, revenue: 800, avgCheck: 400, cancelled: 1, cancelRate: 1 / 3, customers: 2 });
    expect(totals([])).toEqual({ orders: 0, revenue: 0, avgCheck: 0, cancelled: 0, cancelRate: 0, customers: 0 });
  });

  it("раскладывает по дням и часам, считает топ позиций и кофейни", () => {
    const { from } = periodRange(7, new Date(2026, 11, 6, 18));
    const res = buildAnalytics(
      [
        order({ createdAt: at(6, 9) }),
        order({ createdAt: at(6, 9), total: 600, shopId: "s2", items: [{ productName: "Раф", unitPrice: 300, quantity: 2 }] }),
        order({ createdAt: at(1, 23), items: [{ productName: "Раф", unitPrice: 300, quantity: 1 }] }),
        order({ createdAt: at(5, 9), status: "CANCELLED", items: [{ productName: "Чай", unitPrice: 999, quantity: 9 }] }),
      ],
      [order({ createdAt: at(25, 12) })],
      { days: 7, from, shops: [{ id: "s1", name: "Тверская" }, { id: "s2", name: "Арбат" }] },
    );
    expect(res.daily).toHaveLength(7);
    expect(res.daily[0]).toEqual({ date: "2026-11-30", orders: 0, revenue: 0 });
    expect(res.daily.at(-1)).toEqual({ date: "2026-12-06", orders: 2, revenue: 900 });
    expect(res.daily.find((x) => x.date === "2026-12-05")).toEqual({ date: "2026-12-05", orders: 0, revenue: 0 });
    expect(res.hourly[9].orders).toBe(2);
    expect(res.hourly[23].orders).toBe(1);
    expect(res.topProducts).toEqual([
      { name: "Раф", nameEn: "", nameAz: "", quantity: 3, revenue: 900 },
      { name: "Латте", nameEn: "", nameAz: "", quantity: 1, revenue: 300 },
    ]);
    expect(res.byShop).toEqual([
      // выручка равна — выше та, где больше заказов
      { shopId: "s1", name: "Тверская", orders: 2, revenue: 600 },
      { shopId: "s2", name: "Арбат", orders: 1, revenue: 600 },
    ]);
    expect(res.previous.revenue).toBe(300);
  });

  it("изменение к прошлому периоду", () => {
    expect(delta(150, 100)).toBe(0.5);
    expect(delta(50, 100)).toBe(-0.5);
    expect(delta(10, 0)).toBeNull();
  });
});

describe("CSV", () => {
  it("кавычки, разделитель и переносы", () => {
    expect(csvCell('Раф "Пряный"; большой')).toBe('"Раф ""Пряный""; большой"');
    expect(csvCell("две\nстроки")).toBe('"две\nстроки"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(-5)).toBe("-5");
  });

  it("формулы Excel не выполняются", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+7 900")).toBe("'+7 900");
  });

  it("BOM, заголовок и CRLF", () => {
    expect(toCsv(["a", "b"], [[1, "x"]])).toBe("﻿a;b\r\n1;x\r\n");
  });
});

describe("параметры запросов", () => {
  it("период аналитики: 7 по умолчанию, только 7/30/90", () => {
    expect(analyticsQuerySchema.parse({}).days).toBe(7);
    expect(analyticsQuerySchema.parse({ days: "30" }).days).toBe(30);
    expect(analyticsQuerySchema.safeParse({ days: "14" }).success).toBe(false);
  });

  it("история: пустые поля игнорируются, даты — локальные дни", () => {
    const q = historyQuerySchema.parse({ status: "", q: "", from: "2026-12-01", page: "2" });
    expect(q.status).toBeUndefined();
    expect(q.q).toBeUndefined();
    expect(q.from && dayKey(q.from)).toBe("2026-12-01");
    expect(q.page).toBe(2);
    expect(historyQuerySchema.safeParse({ status: "LOST" }).success).toBe(false);
    expect(historyQuerySchema.safeParse({ from: "01.12.2026" }).success).toBe(false);
  });
});
