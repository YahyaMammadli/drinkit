import { z } from "zod";
import { MENU_KINDS } from "@/lib/menu/kinds";
import { ORDER_STATUSES } from "./order";

export const orderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES) });

const name = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong");
const price = z.number({ error: "priceInvalid" }).int("priceInvalid").min(0, "priceInvalid").max(100_000, "priceInvalid");
const optionalId = z.string().min(1).optional();

const translation = z.string().trim().max(60, "tooLong");
const shortTranslation = z.string().trim().max(40, "tooLong").default("");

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
  imageUrl: z
    .string()
    .regex(/^(\/uploads|https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/products)\/[\w-]+\.(jpg|png|webp)$/, "invalid")
    .nullable()
    .default(null),
  badge: z.enum(["HIT"]).nullable().default(null),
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
        nameEn: shortTranslation,
        nameAz: shortTranslation,
        required: z.boolean().default(false),
        multiple: z.boolean().default(false),
        options: z
          .array(z.object({ id: optionalId, name: name(40), nameEn: shortTranslation, nameAz: shortTranslation, priceDelta: price }))
          .min(1, "optionsRequired")
          .max(20, "tooMany"),
      }),
    )
    .max(10, "tooMany")
    .default([]),
});
export type ProductInput = z.infer<typeof productSchema>;

export const menuSwitchSchema = z.object({ kind: z.enum(MENU_KINDS), enabled: z.boolean() });

export const productAvailabilitySchema = z.object({ isAvailable: z.boolean() });

const shopFields = {
  name: name(80),
  nameEn: z.string().trim().max(80, "tooLong"),
  nameAz: z.string().trim().max(80, "tooLong"),
  address: z.string().trim().min(1, "addressRequired").max(160, "tooLong"),
  addressEn: z.string().trim().max(160, "tooLong"),
  addressAz: z.string().trim().max(160, "tooLong"),
  openingHours: z.string().trim().min(1, "hoursRequired").max(40, "tooLong"),
  openingHoursEn: z.string().trim().max(40, "tooLong"),
  openingHoursAz: z.string().trim().max(40, "tooLong"),
  acceptsOrders: z.boolean(),
};
export const shopSchema = z.object({
  ...shopFields,
  nameEn: shopFields.nameEn.default(""),
  nameAz: shopFields.nameAz.default(""),
  addressEn: shopFields.addressEn.default(""),
  addressAz: shopFields.addressAz.default(""),
  openingHoursEn: shopFields.openingHoursEn.default(""),
  openingHoursAz: shopFields.openingHoursAz.default(""),
  acceptsOrders: z.boolean().default(true),
});
export const shopPatchSchema = z.object(shopFields).partial();

export const assignAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email("emailInvalid"),
  shopId: z.string().min(1, "shopRequired"),
});
export const updateAdminSchema = z.object({ shopId: z.string().min(1, "shopRequired") });
