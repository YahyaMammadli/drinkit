import { z } from "zod";

export const orderItemSchema = z.object({
  productId: z.string().min(1),
  sizeId: z.string().min(1),
  optionIds: z.array(z.string().min(1)).max(20).default([]),
  quantity: z.number().int().min(1, "qtyMin").max(20, "qtyMax"),
});

/** Оплата при получении и «как можно скорее» — других вариантов в MVP нет. */
export const createOrderSchema = z.object({
  shopId: z.string().min(1, "shopRequired"),
  comment: z
    .string()
    .trim()
    .max(300, "commentMax")
    .optional()
    .transform((v) => v || undefined),
  items: z.array(orderItemSchema).min(1, "cartEmpty").max(30, "tooManyItems"),
});
export type CreateOrderInput = z.input<typeof createOrderSchema>;

export const ORDER_STATUSES = ["NEW", "PREPARING", "READY", "COMPLETED", "CANCELLED"] as const;
export type OrderStatusValue = (typeof ORDER_STATUSES)[number];
