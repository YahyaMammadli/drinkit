import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/auth/errors";
import { db } from "@/lib/db";
import { newUntil } from "@/lib/menu/badge";
import type { Translated } from "@/lib/menu/localize";
import type { CategoryInput, ProductInput } from "@/lib/validation/admin";

// ───────────── Категории ─────────────

export type AdminCategory = { id: string; name: string; nameEn: string; nameAz: string; slug: string; isHidden: boolean; sortOrder: number; productCount: number };

export async function listCategories(): Promise<AdminCategory[]> {
  const rows = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return rows.map(({ _count, ...c }) => ({ ...c, productCount: _count.products }));
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", ə: "e", ğ: "g", ı: "i", ö: "o", ü: "u", ç: "c", ş: "s",
};

/** «Зимнее меню» → «zimnee-menyu». */
export function slugify(s: string) {
  return (
    [...s.toLowerCase()]
      .map((ch) => TRANSLIT[ch] ?? ch)
      .join("")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "category"
  );
}

async function ensureSlugFree(slug: string, exceptId?: string) {
  const taken = await db.category.findFirst({ where: { slug, ...(exceptId && { id: { not: exceptId } }) } });
  if (taken) throw new AppError(409, "SLUG_TAKEN", { fields: { slug: "SLUG_TAKEN" } });
}

export async function createCategory(input: CategoryInput) {
  const slug = input.slug ?? slugify(input.name);
  await ensureSlugFree(slug);
  const last = await db.category.aggregate({ _max: { sortOrder: true } });
  await db.category.create({
    data: { name: input.name, nameEn: input.nameEn, nameAz: input.nameAz, slug, isHidden: input.isHidden, sortOrder: (last._max.sortOrder ?? -1) + 1 },
  });
}

export async function updateCategory(id: string, input: Partial<CategoryInput>) {
  if (!(await db.category.findUnique({ where: { id } }))) throw new AppError(404, "CATEGORY_NOT_FOUND");
  if (input.slug) await ensureSlugFree(input.slug, id);
  await db.category.update({ where: { id }, data: input });
}

export async function deleteCategory(id: string) {
  const c = await db.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
  if (!c) throw new AppError(404, "CATEGORY_NOT_FOUND");
  if (c._count.products) throw new AppError(409, "CATEGORY_NOT_EMPTY", { count: c._count.products });
  await db.category.delete({ where: { id } });
}

/** Порядок категорий = порядок в меню на сайте. */
export async function reorderCategories(ids: string[]) {
  const all = await db.category.findMany({ select: { id: true } });
  const known = new Set(all.map((c) => c.id));
  if (ids.length !== known.size || ids.some((id) => !known.has(id))) throw new AppError(409, "REORDER_STALE");
  await db.$transaction(ids.map((id, i) => db.category.update({ where: { id }, data: { sortOrder: i } })));
}

// ───────────── Позиции ─────────────

const productInclude = {
  category: { select: { id: true, name: true, nameEn: true, nameAz: true } },
  sizes: { orderBy: { sortOrder: "asc" } },
  optionGroups: { orderBy: { sortOrder: "asc" }, include: { options: { orderBy: { sortOrder: "asc" } } } },
} satisfies Prisma.ProductInclude;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export type AdminProduct = ProductInput & {
  id: string;
  category: Translated & { id: string };
  /** Пока позиция — новинка: до какого момента (ISO), иначе null */
  newUntil: string | null;
};

const toAdminProduct = (p: ProductRow, now = new Date()): AdminProduct => ({
  id: p.id,
  newUntil: now < newUntil(p.createdAt) ? newUntil(p.createdAt).toISOString() : null,
  categoryId: p.categoryId,
  category: p.category,
  name: p.name,
  nameEn: p.nameEn,
  nameAz: p.nameAz,
  description: p.description,
  descriptionEn: p.descriptionEn,
  descriptionAz: p.descriptionAz,
  imageUrl: p.imageUrl,
  badge: p.badge,
  menu: p.menu,
  isAvailable: p.isAvailable,
  sizes: p.sizes.map((s) => ({ id: s.id, label: s.label, price: s.price })),
  optionGroups: p.optionGroups.map((g) => ({
    id: g.id,
    name: g.name,
    required: g.required,
    multiple: g.multiple,
    options: g.options.map((o) => ({ id: o.id, name: o.name, priceDelta: o.priceDelta })),
  })),
});

export async function listProducts(): Promise<AdminProduct[]> {
  const rows = await db.product.findMany({
    include: productInclude,
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map((p) => toAdminProduct(p));
}

async function ensureCategory(id: string) {
  if (!(await db.category.findUnique({ where: { id } }))) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", { fields: { categoryId: "CATEGORY_NOT_FOUND" } });
  }
}

export async function createProduct(input: ProductInput) {
  await ensureCategory(input.categoryId);
  const last = await db.product.aggregate({ where: { categoryId: input.categoryId }, _max: { sortOrder: true } });
  const p = await db.product.create({
    data: {
      categoryId: input.categoryId,
      name: input.name,
      nameEn: input.nameEn,
      nameAz: input.nameAz,
      description: input.description,
      descriptionEn: input.descriptionEn,
      descriptionAz: input.descriptionAz,
      imageUrl: input.imageUrl,
      badge: input.badge,
      menu: input.menu,
      isAvailable: input.isAvailable,
      sortOrder: (last._max.sortOrder ?? -1) + 1,
      sizes: { create: input.sizes.map((s, i) => ({ label: s.label, price: s.price, sortOrder: i })) },
      optionGroups: {
        create: input.optionGroups.map((g, gi) => ({
          name: g.name,
          required: g.required,
          multiple: g.multiple,
          sortOrder: gi,
          options: { create: g.options.map((o, oi) => ({ name: o.name, priceDelta: o.priceDelta, sortOrder: oi })) },
        })),
      },
    },
    include: productInclude,
  });
  return toAdminProduct(p);
}

/**
 * Полное обновление позиции. Размеры и опции с известным id обновляются на месте —
 * id сохранены в старых заказах для «Повторить заказ»; отсутствующие удаляются, новые создаются.
 */
export async function updateProduct(id: string, input: ProductInput) {
  const current = await db.product.findUnique({ where: { id }, include: productInclude });
  if (!current) throw new AppError(404, "PRODUCT_NOT_FOUND");
  await ensureCategory(input.categoryId);

  const own = <T extends { id: string }>(rows: T[]) => new Set(rows.map((r) => r.id));
  const sizeIds = own(current.sizes);
  const groupIds = own(current.optionGroups);
  const optionIds = own(current.optionGroups.flatMap((g) => g.options));
  // Чужой id (от другой позиции) считаем новым элементом
  const keep = (set: Set<string>, rid?: string) => (rid && set.has(rid) ? rid : undefined);

  await db.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: {
        categoryId: input.categoryId,
        name: input.name,
        nameEn: input.nameEn,
        nameAz: input.nameAz,
        description: input.description,
        descriptionEn: input.descriptionEn,
        descriptionAz: input.descriptionAz,
        imageUrl: input.imageUrl,
        badge: input.badge,
        menu: input.menu,
        isAvailable: input.isAvailable,
      },
    });

    const keptSizes = input.sizes.map((s) => keep(sizeIds, s.id)).filter(Boolean) as string[];
    await tx.productSize.deleteMany({ where: { productId: id, id: { notIn: keptSizes } } });
    for (const [i, s] of input.sizes.entries()) {
      const sid = keep(sizeIds, s.id);
      const data = { label: s.label, price: s.price, sortOrder: i };
      if (sid) await tx.productSize.update({ where: { id: sid }, data });
      else await tx.productSize.create({ data: { ...data, productId: id } });
    }

    const keptGroups = input.optionGroups.map((g) => keep(groupIds, g.id)).filter(Boolean) as string[];
    await tx.optionGroup.deleteMany({ where: { productId: id, id: { notIn: keptGroups } } });
    for (const [gi, g] of input.optionGroups.entries()) {
      const data = { name: g.name, required: g.required, multiple: g.multiple, sortOrder: gi };
      let gid = keep(groupIds, g.id);
      if (gid) await tx.optionGroup.update({ where: { id: gid }, data });
      else gid = (await tx.optionGroup.create({ data: { ...data, productId: id } })).id;

      const keptOptions = g.options.map((o) => keep(optionIds, o.id)).filter(Boolean) as string[];
      await tx.option.deleteMany({ where: { groupId: gid, id: { notIn: keptOptions } } });
      for (const [oi, o] of g.options.entries()) {
        const odata = { name: o.name, priceDelta: o.priceDelta, sortOrder: oi, groupId: gid };
        const oid = keep(optionIds, o.id);
        if (oid) await tx.option.update({ where: { id: oid }, data: odata });
        else await tx.option.create({ data: odata });
      }
    }
  });

  return toAdminProduct(await db.product.findUniqueOrThrow({ where: { id }, include: productInclude }));
}

export async function setProductAvailability(id: string, isAvailable: boolean) {
  const { count } = await db.product.updateMany({ where: { id }, data: { isAvailable } });
  if (!count) throw new AppError(404, "PRODUCT_NOT_FOUND");
}

/** Удаление позиции. В старых заказах остаётся снимок (название, размер, цена), ссылка обнуляется. */
export async function deleteProduct(id: string) {
  const { count } = await db.product.deleteMany({ where: { id } });
  if (!count) throw new AppError(404, "PRODUCT_NOT_FOUND");
}
