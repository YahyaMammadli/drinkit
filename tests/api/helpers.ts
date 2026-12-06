import { randomUUID } from "node:crypto";
import type { Role } from "@/generated/prisma/client";
import { signAccessToken } from "@/lib/auth/tokens";
import { db } from "@/lib/db";
import type { MenuKind } from "@/lib/menu/kinds";

export { db };

/** Уникальный суффикс: тесты не чистят базу, а работают со своими данными. */
export const uid = () => randomUUID().slice(0, 8);

type Handler = (req: Request, ctx: never) => Promise<Response>;

/** Вызов Route Handler как из axios: Bearer-токен, x-locale, JSON. */
export async function call(
  handler: Handler,
  opts: { method?: string; path?: string; body?: unknown; token?: string; locale?: string; params?: Record<string, string> } = {},
) {
  const headers: Record<string, string> = { "x-locale": opts.locale ?? "ru" };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  const req = new Request(`http://test${opts.path ?? "/api"}`, {
    method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const res = await handler(req, { params: Promise.resolve(opts.params ?? {}) } as never);
  const text = await res.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: res.status, body: (text ? JSON.parse(text) : null) as any };
}

export async function makeUser(opts: { role?: Role; verified?: boolean; shopId?: string | null } = {}) {
  const id = uid();
  const user = await db.user.create({
    data: {
      name: `Тест ${id}`,
      email: `test-${id}@drinkit.test`,
      passwordHash: "x",
      role: opts.role ?? "USER",
      emailVerified: opts.verified === false ? null : new Date(),
      shopId: opts.shopId ?? null,
    },
  });
  const { token } = await signAccessToken({
    sub: user.id,
    role: user.role,
    emailVerified: Boolean(user.emailVerified),
    shopId: user.shopId,
  });
  return { user, token };
}

export const makeShop = (acceptsOrders = true) =>
  db.shop.create({ data: { name: `Кофейня ${uid()}`, address: "ул. Тестовая, 1", acceptsOrders } });

/** Категория с одной позицией: размеры S/M и обязательная группа «Молоко». */
export async function makeProduct(opts: { isAvailable?: boolean; hidden?: boolean; menu?: MenuKind } = {}) {
  const id = uid();
  const category = await db.category.create({ data: { name: `Кат ${id}`, slug: `cat-${id}`, isHidden: opts.hidden ?? false, sortOrder: 900 } });
  const product = await db.product.create({
    data: {
      categoryId: category.id,
      name: `Латте ${id}`,
      menu: opts.menu,
      isAvailable: opts.isAvailable ?? true,
      sizes: { create: [{ label: "S", price: 250, sortOrder: 0 }, { label: "M", price: 300, sortOrder: 1 }] },
      optionGroups: {
        create: [{
          name: "Молоко", required: true, sortOrder: 0,
          options: { create: [{ name: "Обычное", priceDelta: 0, sortOrder: 0 }, { name: "Овсяное", priceDelta: 60, sortOrder: 1 }] },
        }],
      },
    },
    include: { sizes: { orderBy: { sortOrder: "asc" } }, optionGroups: { include: { options: { orderBy: { sortOrder: "asc" } } } } },
  });
  return { category, product, sizes: product.sizes, milk: product.optionGroups[0].options };
}
