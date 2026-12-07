import type { CardBrand } from "@/lib/payments/card";
import type { OrderStatusValue, PaymentMethodValue } from "@/lib/validation/order";

export type OrderItemView = {
  id: string;
  productId: string | null;
  /** Русское название на момент заказа; переводы — от позиции (пусто, если её удалили или перевода нет) */
  productName: string;
  nameEn: string;
  nameAz: string;
  sizeId: string | null;
  sizeLabel: string;
  options: { id: string; group: string; name: string; priceDelta: number }[];
  unitPrice: number;
  quantity: number;
};

export type OrderView = {
  id: string;
  number: number;
  pickupCode: string;
  status: OrderStatusValue;
  comment: string | null;
  /** в рублях */
  total: number;
  /** валюта заказа, курс на момент оформления и сумма к оплате в ней */
  currency: string;
  rate: number;
  amount: number;
  createdAt: string;
  updatedAt: string;
  shop: { id: string; name: string; address: string };
  /** status и карта — только у оплаты картой */
  payment: { method: PaymentMethodValue; status?: "PAID" | "REFUNDED"; cardBrand?: CardBrand; cardLast4?: string };
  items: OrderItemView[];
};
