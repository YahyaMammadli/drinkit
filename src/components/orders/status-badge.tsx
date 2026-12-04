"use client";

import { useI18n } from "@/i18n/client";
import type { OrderStatusValue } from "@/lib/validation/order";

const styles: Record<OrderStatusValue, string> = {
  NEW: "bg-ice text-link",
  PREPARING: "bg-peach text-peach-ink",
  READY: "bg-lime text-coal",
  COMPLETED: "bg-muted text-muted-foreground",
  CANCELLED: "bg-pink text-danger",
};

export function StatusBadge({ status }: { status: OrderStatusValue }) {
  const { d } = useI18n();
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${styles[status]}`}>{d.order.status[status]}</span>;
}
