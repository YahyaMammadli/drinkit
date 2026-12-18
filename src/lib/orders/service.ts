import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/auth/errors";
import { generatePickupCode } from "@/lib/auth/crypto";
import { convertRub } from "@/lib/currency/convert";
import { BASE_CURRENCY } from "@/lib/currency/types";
import { db } from "@/lib/db";
import { priceLine } from "@/lib/menu/line";
import { localName, localShop, localSize } from "@/lib/menu/localize";
import { getProductsForOrder } from "@/lib/menu/queries";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { type CardBrand, cardBrand, cardDigits } from "@/lib/payments/card";
import type { CreateOrderInput, OrderPayment } from "@/lib/validation/order";
import type { OrderItemView, OrderView } from "./types";

export const orderInclude = {
  shop: { select: { id: true, name: true, nameEn: true, nameAz: true, address: true, addressEn: true, addressAz: true, openingHours: true, openingHoursEn: true, openingHoursAz: true } },
  items: { orderBy: { id: "asc" }, include: { product: { select: { nameEn: true, nameAz: true } } } },
  payment: { select: { status: true, cardBrand: true, cardLast4: true } },
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function toOrderView(o: OrderWithRelations, locale: Locale = DEFAULT_LOCALE): OrderView {
  const { id, name, address } = localShop(o.shop, locale);
  return {
    id: o.id,
    number: o.number,
    pickupCode: o.pickupCode,
    status: o.status,
    comment: o.comment,
    total: o.total,
    currency: o.currency,
    rate: Number(o.currencyRate),
    amount: Number(o.amount),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    shop: { id, name, address },
    payment: {
      method: o.paymentMethod,
      ...(o.payment && { status: o.payment.status, cardBrand: o.payment.cardBrand as CardBrand, cardLast4: o.payment.cardLast4 }),
    },
    items: o.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      nameEn: i.product?.nameEn ?? "",
      nameAz: i.product?.nameAz ?? "",
      sizeId: i.sizeId,
      sizeLabel: localSize(i.sizeLabel, locale),
      options: i.options as OrderItemView["options"],
      unitPrice: i.unitPrice,
      quantity: i.quantity,
    })),
  };
}

export async function toGuestOrderViews(orders: OrderWithRelations[], locale: Locale): Promise<OrderView[]> {
  const views = orders.map((o) => toOrderView(o, locale));
  if (locale === DEFAULT_LOCALE) return views;
  const ids = [...new Set(views.flatMap((v) => v.items.flatMap((i) => i.options.map((o) => o.id))))];
  const rows = await db.option.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, nameEn: true, nameAz: true, group: { select: { name: true, nameEn: true, nameAz: true } } },
  });
  const known = new Map(rows.map((r) => [r.id, r]));
  return views.map((v) => ({
    ...v,
    items: v.items.map((i) => ({
      ...i,
      options: i.options.map((o) => {
        const row = known.get(o.id);
        if (!row || row.name !== o.name) return o;
        return { ...o, name: localName(row, locale), group: row.group.name === o.group ? localName(row.group, locale) : o.group };
      }),
    })),
  }));
}

export async function createOrder(
  userId: string,
  input: {
    shopId: string;
    comment?: string;
    items: Required<CreateOrderInput>["items"];
    payment?: OrderPayment;
    currency?: string;
    expectedTotal?: number;
  },
) {
  const customer = await db.user.findUnique({ where: { id: userId }, select: { blockedAt: true } });
  if (!customer || customer.blockedAt) throw new AppError(403, "ACCOUNT_BLOCKED");
  const shop = await db.shop.findUnique({ where: { id: input.shopId } });
  if (!shop) throw new AppError(400, "SHOP_NOT_FOUND");
  if (!shop.acceptsOrders) throw new AppError(409, "SHOP_CLOSED");

  const products = await getProductsForOrder([...new Set(input.items.map((i) => i.productId))]);
  const items: Prisma.OrderItemCreateWithoutOrderInput[] = [];
  for (const item of input.items) {
    const product = products.get(item.productId);
    if (!product) throw new AppError(409, "PRODUCT_UNAVAILABLE");
    const line = priceLine(product, { sizeId: item.sizeId, optionIds: item.optionIds ?? [] });
    if (!line.ok) throw new AppError(409, "ITEM_INVALID", { line: line.reason, productId: product.id });
    items.push({
      product: { connect: { id: product.id } },
      productName: product.name,
      sizeId: item.sizeId,
      sizeLabel: line.sizeLabel,
      options: line.options,
      unitPrice: line.unitPrice,
      quantity: item.quantity,
    });
  }
  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  const currency = input.currency ?? BASE_CURRENCY;
  let rate = 1;
  if (currency !== BASE_CURRENCY) {
    const row = await db.currency.findUnique({ where: { code: currency } });
    if (!row?.enabled) throw new AppError(409, "CURRENCY_UNAVAILABLE");
    rate = Number(row.rate);
  }
  const amount = convertRub(total, rate, currency);
  if (input.expectedTotal !== undefined && Math.abs(input.expectedTotal - amount) > 0.001) {
    throw new AppError(409, "PRICE_CHANGED", { total: amount });
  }
  const payment = input.payment ?? { method: "ON_PICKUP" };

  const order = await db.order.create({
    data: {
      user: { connect: { id: userId } },
      shop: { connect: { id: shop.id } },
      pickupCode: generatePickupCode(),
      comment: input.comment,
      total,
      currency,
      currencyRate: rate,
      amount,
      items: { create: items },
      paymentMethod: payment.method,
      ...(payment.method === "CARD" && {
        payment: {
          create: {
            amount,
            currency,
            cardBrand: cardBrand(payment.card.number),
            cardLast4: cardDigits(payment.card.number).slice(-4),
            cardExpMonth: payment.card.expiry.month,
            cardExpYear: payment.card.expiry.year,
          },
        },
      }),
    },
    include: orderInclude,
  });
  return toOrderView(order);
}
