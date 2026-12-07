import { z } from "zod";
import { MENU_KINDS } from "@/lib/menu/kinds";
import { ORDER_STATUSES } from "./order";

/** Сообщения — ключи словаря validation.*, переводит route(). */

export const orderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES) });

const name = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong");
const price = z.number({ error: "priceInvalid" }).int("priceInvalid").min(0, "priceInvalid").max(100_000, "priceInvalid");
const optionalId = z.string().min(1).optional();

/** Перевод названия: можно оставить пустым — тогда на сайте будет русское. */
const translation = z.string().trim().max(60, "tooLong");

const categoryFields = {
  name: name(60),
  nameEn: translation,
  nameAz: translation,
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(60, "tooLong")
    .regex(/^[a-z0-9-]*$/, "slugInvalid")
    .optional()
    .transform((v) => v || undefined),
  isHidden: z.boolean(),
};

export const categorySchema = z.object({
  ...categoryFields,
  nameEn: translation.default(""),
  nameAz: translation.default(""),
  isHidden: z.boolean().default(false),
});
export type CategoryInput = z.infer<typeof categorySchema>;

/** Без значений по умолчанию: в zod 4 .partial() их всё равно подставляет, и PATCH стирал бы непереданные поля. */
export const categoryPatchSchema = z.object(categoryFields).partial();

export const reorderSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(200) });

export const productSchema = z.object({
  categoryId: z.string().min(1, "categoryRequired"),
  name: name(80),
  nameEn: z.string().trim().max(80, "tooLong").default(""),
  nameAz: z.string().trim().max(80, "tooLong").default(""),
  description: z.string().trim().max(300, "tooLong").default(""),
  descriptionEn: z.string().trim().max(300, "tooLong").default(""),
  descriptionAz: z.string().trim().max(300, "tooLong").default(""),
  /** Только адреса, которые выдаёт saveUpload: свой /uploads/… или Vercel Blob */
  imageUrl: z
    .string()
    .regex(/^(\/uploads|https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/products)\/[\w-]+\.(jpg|png|webp)$/, "invalid")
    .nullable()
    .default(null),
  /** Вручную — только «Хит»: «Новинку» сайт ставит сам на первые две недели */
  badge: z.enum(["HIT"]).nullable().default(null),
  /** Меню выбирают явно при каждом создании позиции — без значения по умолчанию */
  menu: z.enum(MENU_KINDS, { error: "menuRequired" }),
  isAvailable: z.boolean().default(true),
  sizes: z
    .array(z.object({ id: optionalId, label: name(40), price }))
    .min(1, "sizesRequired")
    .max(6, "tooMany"),
  optionGroups: z
    .array(
      z.object({
        id: optionalId,
        name: name(40),
        required: z.boolean().default(false),
        multiple: z.boolean().default(false),
        options: z
          .array(z.object({ id: optionalId, name: name(40), priceDelta: price }))
          .min(1, "optionsRequired")
          .max(20, "tooMany"),
      }),
    )
    .max(10, "tooMany")
    .default([]),
});
export type ProductInput = z.infer<typeof productSchema>;

export const menuSwitchSchema = z.object({ kind: z.enum(MENU_KINDS), enabled: z.boolean() });

/** Переключатель стоп-листа в таблице — без отправки всей позиции. */
export const productAvailabilitySchema = z.object({ isAvailable: z.boolean() });

export const shopSchema = z.object({
  name: name(80),
  address: z.string().trim().min(1, "addressRequired").max(160, "tooLong"),
  openingHours: z.string().trim().min(1, "hoursRequired").max(40, "tooLong"),
  acceptsOrders: z.boolean().default(true),
});
export const shopPatchSchema = shopSchema.partial();

export const assignAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email("emailInvalid"),
  shopId: z.string().min(1, "shopRequired"),
});
export const updateAdminSchema = z.object({ shopId: z.string().min(1, "shopRequired") });
