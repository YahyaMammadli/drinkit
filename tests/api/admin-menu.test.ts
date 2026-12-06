import { describe, expect, it } from "vitest";
import { DELETE as deleteCategory, PATCH as patchCategory } from "@/app/api/admin/categories/[id]/route";
import { PUT as reorder } from "@/app/api/admin/categories/order/route";
import { POST as createCategory } from "@/app/api/admin/categories/route";
import { DELETE as deleteProduct, PATCH as setAvailable, PUT as updateProduct } from "@/app/api/admin/products/[id]/route";
import { POST as createProduct } from "@/app/api/admin/products/route";
import { getMenu } from "@/lib/menu/queries";
import { call, db, makeShop, makeUser, uid } from "./helpers";

const staff = async () => (await makeUser({ role: "ADMIN", shopId: (await makeShop()).id })).token;

describe("категории", () => {
  it("обычному пользователю закрыто", async () => {
    const r = await call(createCategory, { token: (await makeUser()).token, body: { name: "X" } });
    expect(r.status).toBe(403);
  });

  it("ссылка создаётся из названия; занятая ссылка — 409 с ошибкой поля", async () => {
    const token = await staff();
    const name = `Зимнее меню ${uid()}`;
    const r = await call(createCategory, { token, body: { name } });
    expect(r.status).toBe(201);
    const created = r.body.categories.find((c: { name: string }) => c.name === name);
    expect(created.slug).toMatch(/^zimnee-menyu-[0-9a-f]+$/);

    const dup = await call(createCategory, { token, body: { name: "Другое", slug: created.slug } });
    expect(dup).toMatchObject({ status: 409, body: { error: { code: "SLUG_TAKEN", fields: { slug: expect.any(String) } } } });
  });

  it("порядок: нужен полный список; устаревший — 409", async () => {
    const token = await staff();
    const ids = (await db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true } })).map((c) => c.id);
    const reversed = [...ids].reverse();
    const r = await call(reorder, { method: "PUT", token, body: { ids: reversed } });
    expect(r.status).toBe(200);
    expect(r.body.categories.map((c: { id: string }) => c.id)).toEqual(reversed);
    expect((await call(reorder, { method: "PUT", token, body: { ids: reversed.slice(1) } })).body.error.code).toBe("REORDER_STALE");
  });

  it("скрытая категория пропадает из меню; непустую удалить нельзя", async () => {
    const token = await staff();
    const cat = await db.category.create({ data: { name: `Кат ${uid()}`, slug: `c-${uid()}` } });
    const product = await db.product.create({ data: { categoryId: cat.id, name: `Позиция ${uid()}`, sizes: { create: [{ label: "S", price: 100 }] } } });
    expect((await getMenu()).some((c) => c.id === cat.id)).toBe(true);

    await call(patchCategory, { method: "PATCH", token, params: { id: cat.id }, body: { isHidden: true } });
    expect((await getMenu()).some((c) => c.id === cat.id)).toBe(false);

    const del = await call(deleteCategory, { method: "DELETE", token, params: { id: cat.id } });
    expect(del).toMatchObject({ status: 409, body: { error: { code: "CATEGORY_NOT_EMPTY" } } });
    expect(del.body.error.message).toContain("1");

    await db.product.delete({ where: { id: product.id } });
    expect((await call(deleteCategory, { method: "DELETE", token, params: { id: cat.id } })).status).toBe(200);
  });
});

describe("позиции", () => {
  const body = (categoryId: string, menu = "PERMANENT") => ({
    categoryId,
    name: `Раф ${uid()}`,
    description: "Сливки и ваниль",
    badge: "NEW",
    menu,
    sizes: [{ label: "S", price: 280 }, { label: "M", price: 330 }],
    optionGroups: [{ name: "Сироп", multiple: true, options: [{ name: "Ваниль", priceDelta: 40 }, { name: "Карамель", priceDelta: 40 }] }],
  });

  it("создание и обновление сохраняют id размеров и опций, которые остались", async () => {
    const token = await staff();
    const cat = await db.category.create({ data: { name: `Кат ${uid()}`, slug: `c-${uid()}` } });
    const created = (await call(createProduct, { token, body: body(cat.id, "SUMMER") })).body.product;
    expect(created).toMatchObject({ badge: "NEW", menu: "SUMMER", isAvailable: true, category: { id: cat.id } });

    const [s, m] = created.sizes;
    const group = created.optionGroups[0];
    const updated = await call(updateProduct, {
      method: "PUT",
      token,
      params: { id: created.id },
      body: {
        ...body(cat.id, "WINTER"),
        name: created.name,
        // M удалён, S переименован, L добавлен; из опций осталась «Ваниль» и добавлен «Кокос»
        sizes: [{ id: s.id, label: "S · 250 мл", price: 290 }, { label: "L", price: 380 }],
        optionGroups: [{ id: group.id, name: "Сироп", multiple: true, options: [{ id: group.options[0].id, name: "Ваниль", priceDelta: 50 }, { name: "Кокос", priceDelta: 45 }] }],
      },
    });
    expect(updated.status).toBe(200);
    const p = updated.body.product;
    expect(p.menu).toBe("WINTER");
    expect(p.sizes.map((x: { label: string }) => x.label)).toEqual(["S · 250 мл", "L"]);
    expect(p.sizes[0].id).toBe(s.id);
    expect(p.sizes.some((x: { id: string }) => x.id === m.id)).toBe(false);
    expect(p.optionGroups[0].id).toBe(group.id);
    expect(p.optionGroups[0].options[0]).toMatchObject({ id: group.options[0].id, priceDelta: 50 });
    expect(p.optionGroups[0].options.map((o: { name: string }) => o.name)).toEqual(["Ваниль", "Кокос"]);
  });

  it("ошибки формы приходят по путям полей", async () => {
    const token = await staff();
    const r = await call(createProduct, { token, body: { categoryId: "", name: "", sizes: [{ label: "", price: -1 }] } });
    expect(r.status).toBe(422);
    expect(Object.keys(r.body.error.fields)).toEqual(expect.arrayContaining(["categoryId", "name", "menu", "sizes.0.label", "sizes.0.price"]));
  });

  it("стоп-лист виден в публичном меню", async () => {
    const token = await staff();
    const cat = await db.category.create({ data: { name: `Кат ${uid()}`, slug: `c-${uid()}` } });
    const created = (await call(createProduct, { token, body: body(cat.id) })).body.product;
    await call(setAvailable, { method: "PATCH", token, params: { id: created.id }, body: { isAvailable: false } });
    const inMenu = (await getMenu()).find((c) => c.id === cat.id)?.products.find((x) => x.id === created.id);
    expect(inMenu?.isAvailable).toBe(false);
  });

  it("удаление позиции не трогает историю заказов", async () => {
    const token = await staff();
    const shop = await makeShop();
    const { user } = await makeUser();
    const cat = await db.category.create({ data: { name: `Кат ${uid()}`, slug: `c-${uid()}` } });
    const created = (await call(createProduct, { token, body: body(cat.id) })).body.product;
    const order = await db.order.create({
      data: {
        userId: user.id, shopId: shop.id, pickupCode: "1", total: 280,
        items: { create: [{ productId: created.id, productName: created.name, sizeLabel: "S", options: [], unitPrice: 280, quantity: 1 }] },
      },
      include: { items: true },
    });
    expect((await call(deleteProduct, { method: "DELETE", token, params: { id: created.id } })).status).toBe(200);
    const item = await db.orderItem.findUniqueOrThrow({ where: { id: order.items[0].id } });
    expect(item).toMatchObject({ productId: null, productName: created.name, unitPrice: 280 });
    expect((await call(deleteProduct, { method: "DELETE", token, params: { id: created.id } })).status).toBe(404);
  });
});
