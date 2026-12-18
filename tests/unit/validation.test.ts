import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import { dictionaries } from "@/i18n/dictionaries";
import { categorySchema, productSchema, shopSchema } from "@/lib/validation/admin";
import { registerSchema, resetPasswordSchema } from "@/lib/validation/auth";
import { createOrderSchema } from "@/lib/validation/order";

const validationKeys = new Set(Object.keys(dictionaries.ru.validation));

function messages(schema: ZodType, input: unknown) {
  const r = schema.safeParse(input);
  if (r.success) throw new Error("ожидалась ошибка валидации");
  return Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
}

describe("сообщения схем — ключи словаря validation", () => {
  const cases: [string, ZodType, unknown][] = [
    ["регистрация", registerSchema, { name: "", email: "bad", password: "short", passwordConfirm: "x", acceptTerms: false }],
    ["сброс пароля", resetPasswordSchema, { email: "a@b.c", code: "12", password: "abc", passwordConfirm: "abd" }],
    ["заказ", createOrderSchema, { shopId: "", items: [], comment: "x".repeat(301) }],
    ["карта", createOrderSchema, { shopId: "s", items: [], payment: { method: "CARD", card: { number: "4242 4242 4242 4241", expiry: "13/30", cvc: "1" } } }],
    ["просроченная карта", createOrderSchema, { shopId: "s", items: [], payment: { method: "CARD", card: { number: "4242424242424242", expiry: "01/20", cvc: "123" } } }],
    ["позиция", productSchema, { categoryId: "", name: "", sizes: [] }],
    ["категория", categorySchema, { name: "", slug: "Не латиница" }],
    ["кофейня", shopSchema, { name: "", address: "", openingHours: "" }],
  ];
  it.each(cases)("%s", (_, schema, input) => {
    const unknown = Object.entries(messages(schema, input)).filter(([, m]) => !validationKeys.has(m));
    expect(unknown).toEqual([]);
  });
});

describe("registerSchema", () => {
  const ok = { name: "Анна", email: " Anna@Mail.RU ", password: "Secret123", passwordConfirm: "Secret123", acceptTerms: true };

  it("нормализует email", () => {
    expect(registerSchema.parse(ok).email).toBe("anna@mail.ru");
  });
  it("пароли должны совпадать", () => {
    expect(messages(registerSchema, { ...ok, passwordConfirm: "Secret124" })).toMatchObject({ passwordConfirm: "passwordsMismatch" });
  });
  it("телефон необязателен", () => {
    expect(registerSchema.parse({ ...ok, phone: "" }).phone).toBeUndefined();
  });
  it("приводит телефон к международному формату", () => {
    expect(registerSchema.parse({ ...ok, phone: "+994 50 123 45 67" }).phone).toBe("+994501234567");
    expect(registerSchema.parse({ ...ok, phone: "+7 (912) 345-67-89" }).phone).toBe("+79123456789");
  });
  it("отклоняет номер, которого не бывает", () => {
    expect(messages(registerSchema, { ...ok, phone: "+99412" })).toMatchObject({ phone: "phoneInvalid" });
    expect(messages(registerSchema, { ...ok, phone: "12345" })).toMatchObject({ phone: "phoneInvalid" });
  });
});

describe("createOrderSchema", () => {
  const item = { productId: "p", sizeId: "s", quantity: 1 };
  it("пустой комментарий становится undefined", () => {
    expect(createOrderSchema.parse({ shopId: "x", comment: "   ", items: [item] }).comment).toBeUndefined();
  });
  it("не больше 20 штук одной позиции", () => {
    expect(messages(createOrderSchema, { shopId: "x", items: [{ ...item, quantity: 21 }] })).toMatchObject({ "items.0.quantity": "qtyMax" });
  });
});

describe("productSchema", () => {
  const base = { categoryId: "c", name: "Латте", menu: "PERMANENT", sizes: [{ label: "S", price: 250 }] };

  it("значения по умолчанию", () => {
    expect(productSchema.parse(base)).toMatchObject({ description: "", imageUrl: null, badge: null, isAvailable: true, optionGroups: [] });
  });
  it("пустая цена (NaN → null в JSON) — понятная ошибка", () => {
    expect(messages(productSchema, { ...base, sizes: [{ label: "S", price: null }] })).toMatchObject({ "sizes.0.price": "priceInvalid" });
  });
  it("фото — только загруженные файлы", () => {
    expect(productSchema.safeParse({ ...base, imageUrl: "/uploads/abc-1.png" }).success).toBe(true);
    expect(productSchema.safeParse({ ...base, imageUrl: "https://evil.example/x.png" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, imageUrl: "/uploads/../.env" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, imageUrl: "https://abc123.public.blob.vercel-storage.com/products/abc-1.webp" }).success).toBe(true);
    expect(productSchema.safeParse({ ...base, imageUrl: "https://abc123.public.blob.vercel-storage.com/other/x.png" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, imageUrl: "https://abc.public.blob.vercel-storage.com.evil.io/products/x.png" }).success).toBe(false);
  });
  it("меню выбирают явно, только из четырёх", () => {
    expect(messages(productSchema, { ...base, menu: undefined })).toMatchObject({ menu: "menuRequired" });
    expect(messages(productSchema, { ...base, menu: "AUTUMN" })).toMatchObject({ menu: "menuRequired" });
    expect(productSchema.parse({ ...base, menu: "EXPERIMENTAL" }).menu).toBe("EXPERIMENTAL");
  });
  it("группа опций без опций", () => {
    expect(messages(productSchema, { ...base, optionGroups: [{ name: "Молоко", options: [] }] })).toMatchObject({
      "optionGroups.0.options": "optionsRequired",
    });
  });
});

describe("categorySchema", () => {
  it("ссылка приводится к нижнему регистру, пустая — undefined", () => {
    expect(categorySchema.parse({ name: "Кофе", slug: "Coffee-2" }).slug).toBe("coffee-2");
    expect(categorySchema.parse({ name: "Кофе", slug: "" }).slug).toBeUndefined();
  });
});
