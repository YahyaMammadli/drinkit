import type { OrderStatusValue } from "@/lib/validation/order";

export type OrderItemView = {
  id: string;
  productId: string | null;
  productName: string;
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
  createdAt: string;
  updatedAt: string;
  shop: { id: string; name: string; address: string };
  items: OrderItemView[];
};
