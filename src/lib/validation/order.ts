import { z } from "zod";

export const orderItemSchema = z.object({
  productId: z.string().min(1),
  sizeId: z.string().min(1),
  optionIds: z.array(z.string().min(1)).max(20).default([]),
  quantity: z.number().int().min(1, "Минимум 1 шт.").max(20, "Не больше 20 шт. одной позиции"),
});

/** Оплата при получении и «как можно скорее» — других вариантов в MVP нет. */
export const createOrderSchema = z.object({
  shopId: z.string().min(1, "Выберите кофейню"),
  comment: z
    .string()
    .trim()
    .max(300, "Комментарий до 300 символов")
    .optional()
    .transform((v) => v || undefined),
  items: z.array(orderItemSchema).min(1, "Корзина пуста").max(30, "Слишком много позиций"),
});
export type CreateOrderInput = z.input<typeof createOrderSchema>;

export const ORDER_STATUS_LABEL = {
  NEW: "Принят",
  PREPARING: "Готовится",
  READY: "Готов к выдаче",
  COMPLETED: "Выдан",
  CANCELLED: "Отменён",
} as const;
export type OrderStatusValue = keyof typeof ORDER_STATUS_LABEL;
