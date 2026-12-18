import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { BAKU_SHOPS, DEMO_SHOP, DRINKIT_MENU, OPTION_TRANSLATIONS, type MenuSlug, type Serving } from "./menu-data";
import { productPhoto } from "./menu-photos";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const PRODUCT_TRANSLATIONS: Record<string, { nameEn: string; nameAz: string; descriptionEn: string; descriptionAz: string }> = {
  "Флэт уайт": { nameEn: "Flat white", nameAz: "Flet uayt", descriptionEn: "Double ristretto, milk", descriptionAz: "İkiqat ristretto, süd" },
  "Капучино": { nameEn: "Cappuccino", nameAz: "Kapuçino", descriptionEn: "Espresso, milk foam", descriptionAz: "Espresso, süd köpüyü" },
  "Матча латте": { nameEn: "Matcha latte", nameAz: "Matça latte", descriptionEn: "Matcha, coconut milk", descriptionAz: "Matça, kokos südü" },
  "Бамбл": { nameEn: "Bumble", nameAz: "Bambl", descriptionEn: "Espresso, orange, ice", descriptionAz: "Espresso, portağal, buz" },
  "Круассан": { nameEn: "Croissant", nameAz: "Kruassan", descriptionEn: "Buttery and flaky", descriptionAz: "Kərəyağlı, xırtıldayan" },
  "Пряничный раф": { nameEn: "Gingerbread raf", nameAz: "Zəncəfilli raf", descriptionEn: "Espresso, cream, gingerbread syrup, cinnamon", descriptionAz: "Espresso, qaymaq, zəncəfilli şirniyyat siropu, darçın" },
  "Мандариновый латте": { nameEn: "Tangerine latte", nameAz: "Mandarinli latte", descriptionEn: "Espresso, milk, tangerine and zest", descriptionAz: "Espresso, süd, mandarin və qabıq" },
  "Какао с маршмеллоу": { nameEn: "Cocoa with marshmallows", nameAz: "Marşmellou ilə kakao", descriptionEn: "Hot chocolate and a cloud of marshmallows", descriptionAz: "İsti şokolad və marşmellou buludu" },
  "Облепиховый чай": { nameEn: "Sea buckthorn tea", nameAz: "Çaytikanı çayı", descriptionEn: "Sea buckthorn, orange, honey and star anise", descriptionAz: "Çaytikanı, portağal, bal və cirə" },
  "Имбирный пряник": { nameEn: "Gingerbread cookie", nameAz: "Zəncəfilli peçenye", descriptionEn: "Glazed cookie, hand-painted", descriptionAz: "Şirəli peçenye, əl ilə bəzədilib" },
  "Клубничный лимонад": { nameEn: "Strawberry lemonade", nameAz: "Çiyələkli limonad", descriptionEn: "Strawberry, lime, mint and soda", descriptionAz: "Çiyələk, laym, nanə və soda" },
  "Эспрессо-тоник": { nameEn: "Espresso tonic", nameAz: "Espresso-tonik", descriptionEn: "Double espresso, tonic, orange, ice", descriptionAz: "İkiqat espresso, tonik, portağal, buz" },
  "Раф с солёной карамелью и мисо": { nameEn: "Salted caramel miso raf", nameAz: "Duzlu karamel və miso ilə raf", descriptionEn: "A new flavour from our baristas — tell us what you think", descriptionAz: "Baristalardan yeni dad — fikrini bildir" },
};
const tr = (name: string) => ({ name, ...PRODUCT_TRANSLATIONS[name] });
const STARTER = { createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };

async function main() {
  const email = (process.env.SUPERADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) {
    throw new Error("Задайте SUPERADMIN_EMAIL и SUPERADMIN_PASSWORD (от 8 символов) в .env");
  }
  const admin = await db.user.upsert({
    where: { email },
    update: { role: "SUPERADMIN" },
    create: {
      email,
      name: process.env.SUPERADMIN_NAME ?? "Суперадмин",
      passwordHash: await bcrypt.hash(password, 12),
      role: "SUPERADMIN",
      emailVerified: new Date(),
    },
  });
  console.log(`SUPERADMIN: ${admin.email}`);

  await seedDemo();
  await moveLegacyWinterCategory();
  await seedSeasonalMenus();
  await seedDrinkitMenu();
  await seedBakuShops();
  await translateShops();
  await translateOptions();
  await addProductPhotos();
}

async function seedDemo() {
  if ((await db.shop.count()) > 0) return;

  await db.shop.create({ data: DEMO_SHOP });

  const cats = [
    { name: "Кофе", nameEn: "Coffee", nameAz: "Qəhvə", slug: "coffee" },
    { name: "Не кофе", nameEn: "Not coffee", nameAz: "Qəhvəsiz", slug: "not-coffee" },
    { name: "Холодное", nameEn: "Cold", nameAz: "Soyuq", slug: "cold" },
    { name: "Еда", nameEn: "Food", nameAz: "Yemək", slug: "food" },
    { name: "Десерты", nameEn: "Desserts", nameAz: "Desertlər", slug: "desserts" },
  ];
  const categories = await Promise.all(cats.map((c, i) => db.category.create({ data: { ...c, sortOrder: i } })));
  const [coffee, notCoffee, cold, food] = categories;

  const milk = {
    name: "Молоко",
    required: true,
    sortOrder: 0,
    options: {
      create: [
        { name: "Обычное", priceDelta: 0, sortOrder: 0 },
        { name: "Овсяное", priceDelta: 60, sortOrder: 1 },
        { name: "Кокосовое", priceDelta: 60, sortOrder: 2 },
        { name: "Безлактозное", priceDelta: 40, sortOrder: 3 },
      ],
    },
  };
  const extras = {
    name: "Добавки",
    multiple: true,
    sortOrder: 1,
    options: {
      create: [
        { name: "Сироп ваниль", priceDelta: 40, sortOrder: 0 },
        { name: "Сироп карамель", priceDelta: 40, sortOrder: 1 },
        { name: "Доп. шот эспрессо", priceDelta: 70, sortOrder: 2 },
      ],
    },
  };
  const sizes = (base: number) => ({
    create: [
      { label: "S · 250 мл", price: base, sortOrder: 0 },
      { label: "M · 350 мл", price: base + 50, sortOrder: 1 },
      { label: "L · 450 мл", price: base + 90, sortOrder: 2 },
    ],
  });

  await db.product.create({
    data: {
      categoryId: coffee.id, ...STARTER, ...tr("Флэт уайт"), description: "Двойной ристретто, молоко",
      sizes: sizes(260), optionGroups: { create: [milk, extras] },
    },
  });
  await db.product.create({
    data: {
      categoryId: coffee.id, ...STARTER, ...tr("Капучино"), description: "Эспрессо, молочная пена", sortOrder: 1,
      sizes: sizes(230), optionGroups: { create: [milk, extras] },
    },
  });
  await db.product.create({
    data: {
      categoryId: notCoffee.id, ...STARTER, ...tr("Матча латте"), description: "Матча, кокосовое молоко",
      sizes: sizes(320), optionGroups: { create: [milk] },
    },
  });
  await db.product.create({
    data: {
      categoryId: cold.id, ...STARTER, ...tr("Бамбл"), description: "Эспрессо, апельсин, лёд", badge: "HIT",
      sizes: { create: [{ label: "M · 350 мл", price: 290 }, { label: "L · 450 мл", price: 340, sortOrder: 1 }] },
    },
  });
  await db.product.create({
    data: {
      categoryId: food.id, ...STARTER, ...tr("Круассан"), description: "Сливочный, хрустящий",
      sizes: { create: [{ label: "1 шт", price: 190 }] },
    },
  });
  console.log("Демо-кофейня и меню созданы");
}

async function moveLegacyWinterCategory() {
  const legacy = await db.category.findUnique({ where: { slug: "winter" } });
  if (!legacy) return;
  const home: Record<string, string> = {
    "Пряничный раф": "coffee",
    "Мандариновый латте": "coffee",
    "Какао с маршмеллоу": "not-coffee",
    "Облепиховый чай": "not-coffee",
    "Имбирный пряник": "food",
  };
  for (const [name, slug] of Object.entries(home)) {
    const target = await db.category.findUnique({ where: { slug } });
    if (target) await db.product.updateMany({ where: { categoryId: legacy.id, name }, data: { categoryId: target.id, menu: "WINTER" } });
  }
  if ((await db.product.count({ where: { categoryId: legacy.id } })) === 0) {
    await db.category.delete({ where: { id: legacy.id } });
    console.log("Категория «Зимнее меню» убрана: зимние позиции теперь в своих категориях");
  }
}

async function seedSeasonalMenus() {
  const bySlug = async (slug: string) => (await db.category.findUnique({ where: { slug } }))?.id;
  const [coffee, notCoffee, cold, food] = await Promise.all(["coffee", "not-coffee", "cold", "food"].map(bySlug));
  if (!coffee || !notCoffee || !cold || !food) return;

  const milk = {
    name: "Молоко",
    required: true,
    options: {
      create: [
        { name: "Обычное", priceDelta: 0, sortOrder: 0 },
        { name: "Овсяное", priceDelta: 60, sortOrder: 1 },
        { name: "Кокосовое", priceDelta: 60, sortOrder: 2 },
      ],
    },
  };
  const cup = (base: number) => ({
    create: [
      { label: "S · 250 мл", price: base, sortOrder: 0 },
      { label: "M · 350 мл", price: base + 50, sortOrder: 1 },
      { label: "L · 450 мл", price: base + 90, sortOrder: 2 },
    ],
  });
  const glass = (base: number) => ({
    create: [
      { label: "M · 350 мл", price: base, sortOrder: 0 },
      { label: "L · 450 мл", price: base + 50, sortOrder: 1 },
    ],
  });
  const items: Omit<Prisma.ProductUncheckedCreateInput, "sortOrder">[] = [
    { menu: "WINTER", categoryId: coffee, ...STARTER, ...tr("Пряничный раф"), description: "Эспрессо, сливки, пряничный сироп, корица", sizes: cup(310), optionGroups: { create: [milk] } },
    { menu: "WINTER", categoryId: coffee, ...STARTER, ...tr("Мандариновый латте"), description: "Эспрессо, молоко, мандарин и цедра", sizes: cup(290), optionGroups: { create: [milk] } },
    { menu: "WINTER", categoryId: notCoffee, ...STARTER, ...tr("Какао с маршмеллоу"), description: "Горячий шоколад и облако маршмеллоу", badge: "HIT", sizes: cup(260), optionGroups: { create: [milk] } },
    { menu: "WINTER", categoryId: notCoffee, ...STARTER, ...tr("Облепиховый чай"), description: "Облепиха, апельсин, мёд и бадьян", sizes: glass(270) },
    { menu: "WINTER", categoryId: food, ...STARTER, ...tr("Имбирный пряник"), description: "Печенье с глазурью, ручная роспись", sizes: { create: [{ label: "1 шт", price: 140 }] } },
    { menu: "SUMMER", categoryId: cold, ...STARTER, ...tr("Клубничный лимонад"), description: "Клубника, лайм, мята и содовая", sizes: glass(250) },
    { menu: "SUMMER", categoryId: cold, ...STARTER, ...tr("Эспрессо-тоник"), description: "Двойной эспрессо, тоник, апельсин, лёд", sizes: glass(280) },
    { menu: "EXPERIMENTAL", categoryId: coffee, ...STARTER, ...tr("Раф с солёной карамелью и мисо"), description: "Новый вкус от бариста — расскажите, как вам", sizes: cup(330), optionGroups: { create: [milk] } },
  ];
  let created = 0;
  for (const [i, item] of items.entries()) {
    if (await db.product.findFirst({ where: { name: item.name } })) continue;
    await db.product.create({ data: { ...item, sortOrder: 100 + i } });
    created++;
  }
  if (created) console.log(`Сезонные и экспериментальные позиции созданы: ${created}`);
}

const SERVINGS: Record<Serving, (price: number) => { label: string; price: number }[]> = {
  cup: (p) => [{ label: "S · 250 мл", price: p }, { label: "M · 350 мл", price: p + 50 }, { label: "L · 450 мл", price: p + 90 }],
  glass: (p) => [{ label: "M · 350 мл", price: p }, { label: "L · 450 мл", price: p + 50 }],
  shot: (p) => [{ label: "60 мл", price: p }],
  pour: (p) => [{ label: "300 мл", price: p }],
  kids: (p) => [{ label: "150 мл", price: p }],
  juice: (p) => [{ label: "300 мл", price: p }],
  piece: (p) => [{ label: "1 шт", price: p }],
};

async function seedDrinkitMenu() {
  const slugs: MenuSlug[] = ["coffee", "not-coffee", "cold", "food", "desserts"];
  const categories = await db.category.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } });
  const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
  const existing = new Set((await db.product.findMany({ select: { name: true } })).map((p) => p.name));
  const milk = {
    name: "Молоко",
    required: true,
    options: {
      create: [
        { name: "Обычное", priceDelta: 0, sortOrder: 0 },
        { name: "Овсяное", priceDelta: 60, sortOrder: 1 },
        { name: "Кокосовое", priceDelta: 60, sortOrder: 2 },
        { name: "Безлактозное", priceDelta: 40, sortOrder: 3 },
      ],
    },
  };
  let created = 0;
  for (const [i, item] of DRINKIT_MENU.entries()) {
    const { slug, price, serving, milk: withMilk, winter, ...text } = item;
    const category = categoryId.get(slug);
    if (!category || existing.has(text.name)) continue;
    await db.product.create({
      data: {
        ...text,
        ...STARTER,
        categoryId: category,
        menu: winter ? "WINTER" : "PERMANENT",
        sortOrder: 10 + i,
        sizes: { create: SERVINGS[serving](price).map((s, j) => ({ ...s, sortOrder: j })) },
        ...(withMilk && { optionGroups: { create: [milk] } }),
      },
    });
    created++;
  }
  if (created) console.log(`Позиции из меню drinkit добавлены: ${created}`);
}

async function seedBakuShops() {
  let created = 0;
  for (const shop of BAKU_SHOPS) {
    if (await db.shop.findFirst({ where: { name: shop.name } })) continue;
    await db.shop.create({ data: shop });
    created++;
  }
  if (created) console.log(`Кофейни в Баку добавлены: ${created}`);
}

async function translateShops() {
  for (const shop of [DEMO_SHOP, ...BAKU_SHOPS]) {
    const { name, ...translations } = shop;
    await db.shop.updateMany({ where: { name, addressEn: "" }, data: translations });
  }
}

async function translateOptions() {
  for (const [name, translations] of Object.entries(OPTION_TRANSLATIONS)) {
    await db.optionGroup.updateMany({ where: { name, nameEn: "" }, data: translations });
    await db.option.updateMany({ where: { name, nameEn: "" }, data: translations });
  }
}

async function addProductPhotos() {
  const products = await db.product.findMany({ where: { imageUrl: null }, select: { id: true, name: true, nameEn: true } });
  let added = 0;
  for (const p of products) {
    const imageUrl = productPhoto(p.nameEn || p.name);
    if (!imageUrl) continue;
    await db.product.update({ where: { id: p.id }, data: { imageUrl } });
    added++;
  }
  if (added) console.log(`Фото позиций добавлены: ${added}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
