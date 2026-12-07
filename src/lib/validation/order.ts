import { z } from "zod";
import { isExpired, luhnValid, parseExpiry } from "@/lib/payments/card";

export const orderItemSchema = z.object({
  productId: z.string().min(1),
  sizeId: z.string().min(1),
  optionIds: z.array(z.string().min(1)).max(20).default([]),
  quantity: z.number().int().min(1, "qtyMin").max(20, "qtyMax"),
});

/** Данные карты приходят только для проверки: в базу попадают платёжная система, последние 4 цифры и срок. */
export const cardSchema = z.object({
  number: z.string().trim().max(30, "cardInvalid").refine(luhnValid, "cardInvalid"),
  expiry: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const exp = parseExpiry(v);
      if (!exp) ctx.addIssue({ code: "custom", message: "expiryInvalid" });
      else if (isExpired(exp.month, exp.year)) ctx.addIssue({ code: "custom", message: "cardExpired" });
      return exp ?? { month: 0, year: 0 };
    }),
  cvc: z.string().trim().regex(/^\d{3,4}$/, "cvcInvalid"),
});

export const PAYMENT_METHODS = ["ON_PICKUP", "CARD"] as const;
export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number];

export const paymentSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("ON_PICKUP") }),
  z.object({ method: z.literal("CARD"), card: cardSchema }),
]);

export type OrderPayment = z.output<typeof paymentSchema>;

/** «Как можно скорее»; оплата при получении или картой онлайн (пока заглушка без банка). */
export const createOrderSchema = z.object({
  shopId: z.string().min(1, "shopRequired"),
  comment: z
    .string()
    .trim()
    .max(300, "commentMax")
    .optional()
    .transform((v) => v || undefined),
  items: z.array(orderItemSchema).min(1, "cartEmpty").max(30, "tooManyItems"),
  payment: paymentSchema.default({ method: "ON_PICKUP" }),
  /** Валюта, в которой гость оформляет и платит заказ */
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "invalid").default("RUB"),
  /** Сумма в этой валюте, которую видел гость. Если цены или курс успели измениться — заказ не создаётся */
  expectedTotal: z.number().min(0).optional(),
});
export type CreateOrderInput = z.input<typeof createOrderSchema>;

export const ORDER_STATUSES = ["NEW", "PREPARING", "READY", "COMPLETED", "CANCELLED"] as const;
export type OrderStatusValue = (typeof ORDER_STATUSES)[number];
