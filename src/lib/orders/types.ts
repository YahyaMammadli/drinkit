import type { CardBrand } from "@/lib/payments/card";
import type { OrderStatusValue, PaymentMethodValue } from "@/lib/validation/order";

export type OrderItemView = {
  id: string;
  productId: string | null;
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
  total: number;
  currency: string;
  rate: number;
  amount: number;
  createdAt: string;
  updatedAt: string;
  shop: { id: string; name: string; address: string };
  payment: { method: PaymentMethodValue; status?: "PAID" | "REFUNDED"; cardBrand?: CardBrand; cardLast4?: string };
  items: OrderItemView[];
};
