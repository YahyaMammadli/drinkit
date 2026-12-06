import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  // ── Суперадмин (единственный способ его создать) ──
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
}

/** Демо-кофейня и постоянное меню: только в пустую базу. */
async function seedDemo() {
  if ((await db.shop.count()) > 0) return;

  await db.shop.create({
    data: { name: "drinkit на Тверской", address: "Москва, ул. Тверская, 7", openingHours: "08:00–22:00" },
  });

  const cats = ["Кофе", "Не кофе", "Холодное", "Еда", "Десерты"];
  const categories = await Promise.all(
    cats.map((name, i) =>
      db.category.create({
        data: { name, slug: ["coffee", "not-coffee", "cold", "food", "desserts"][i], sortOrder: i },
      }),
    ),
  );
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
      categoryId: coffee.id, name: "Флэт уайт", description: "Двойной ристретто, молоко", badge: "NEW",
      sizes: sizes(260), optionGroups: { create: [milk, extras] },
    },
  });
  await db.product.create({
    data: {
      categoryId: coffee.id, name: "Капучино", description: "Эспрессо, молочная пена", sortOrder: 1,
      sizes: sizes(230), optionGroups: { create: [milk, extras] },
    },
  });
  await db.product.create({
    data: {
      categoryId: notCoffee.id, name: "Матча латте", description: "Матча, кокосовое молоко",
      sizes: sizes(320), optionGroups: { create: [milk] },
    },
  });
  await db.product.create({
    data: {
      categoryId: cold.id, name: "Бамбл", description: "Эспрессо, апельсин, лёд", badge: "HIT",
      sizes: { create: [{ label: "M · 350 мл", price: 290 }, { label: "L · 450 мл", price: 340, sortOrder: 1 }] },
    },
  });
  await db.product.create({
    data: {
      categoryId: food.id, name: "Круассан", description: "Сливочный, хрустящий",
      sizes: { create: [{ label: "1 шт", price: 190 }] },
    },
  });
  console.log("Демо-кофейня и меню созданы");
}

/**
 * Раньше зимние позиции жили в отдельной категории «Зимнее меню» (slug winter). Теперь зима — это меню позиции,
 * а категория — обычная: позиции из сида переезжают в свои категории, опустевшая «Зимнее меню» удаляется.
 */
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

/**
 * Позиции зимнего, летнего и экспериментального меню — в обычных категориях демо-меню.
 * Каждая создаётся один раз (по названию), и в уже заполненную базу тоже — если в ней есть демо-категории.
 */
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
    { menu: "WINTER", categoryId: coffee, name: "Пряничный раф", description: "Эспрессо, сливки, пряничный сироп, корица", badge: "NEW", sizes: cup(310), optionGroups: { create: [milk] } },
    { menu: "WINTER", categoryId: coffee, name: "Мандариновый латте", description: "Эспрессо, молоко, мандарин и цедра", sizes: cup(290), optionGroups: { create: [milk] } },
    { menu: "WINTER", categoryId: notCoffee, name: "Какао с маршмеллоу", description: "Горячий шоколад и облако маршмеллоу", badge: "HIT", sizes: cup(260), optionGroups: { create: [milk] } },
    { menu: "WINTER", categoryId: notCoffee, name: "Облепиховый чай", description: "Облепиха, апельсин, мёд и бадьян", sizes: glass(270) },
    { menu: "WINTER", categoryId: food, name: "Имбирный пряник", description: "Печенье с глазурью, ручная роспись", sizes: { create: [{ label: "1 шт", price: 140 }] } },
    { menu: "SUMMER", categoryId: cold, name: "Клубничный лимонад", description: "Клубника, лайм, мята и содовая", sizes: glass(250) },
    { menu: "SUMMER", categoryId: cold, name: "Эспрессо-тоник", description: "Двойной эспрессо, тоник, апельсин, лёд", sizes: glass(280) },
    { menu: "EXPERIMENTAL", categoryId: coffee, name: "Раф с солёной карамелью и мисо", description: "Новый вкус от бариста — расскажите, как вам", badge: "NEW", sizes: cup(330), optionGroups: { create: [milk] } },
  ];
  let created = 0;
  for (const [i, item] of items.entries()) {
    if (await db.product.findFirst({ where: { name: item.name } })) continue;
    await db.product.create({ data: { ...item, sortOrder: 100 + i } });
    created++;
  }
  if (created) console.log(`Сезонные и экспериментальные позиции созданы: ${created}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
