import { z } from "zod";
import { ANALYTICS_PERIODS, type AnalyticsPeriod } from "@/lib/admin/analytics-core";
import { ORDER_STATUSES } from "./order";

/** Параметры адресной строки: пустые значения считаем отсутствующими. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "invalid")
  .transform((s, ctx) => {
    const [y, m, d] = s.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    // 2026-13-45 Date молча превратил бы в февраль 2027-го
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) ctx.addIssue({ code: "custom", message: "invalid" });
    return date;
  });

export const analyticsQuerySchema = z.object({
  shopId: optional(z.string()),
  days: z.preprocess(
    (v) => (v === undefined || v === null || v === "" ? 7 : Number(v)),
    z
      .number()
      .refine((v): v is AnalyticsPeriod => (ANALYTICS_PERIODS as readonly number[]).includes(v), "invalid")
      .transform((v) => v as AnalyticsPeriod),
  ),
});

export const historyQuerySchema = z.object({
  shopId: optional(z.string()),
  status: optional(z.enum(ORDER_STATUSES)),
  from: optional(day),
  to: optional(day),
  q: optional(z.string().trim().max(100, "tooLong")),
  page: z.preprocess((v) => (v ? Number(v) : 1), z.number().int().min(1).max(10_000)),
});

export const customersQuerySchema = z.object({
  q: optional(z.string().trim().max(100, "tooLong")),
  filter: z.preprocess((v) => v || "all", z.enum(["all", "blocked", "unverified", "staff"])),
  page: z.preprocess((v) => (v ? Number(v) : 1), z.number().int().min(1).max(10_000)),
});

export const customerBlockSchema = z.object({ blocked: z.boolean() });

/** URLSearchParams → объект для схем выше. */
export const queryOf = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
