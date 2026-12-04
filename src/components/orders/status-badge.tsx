import { ORDER_STATUS_LABEL, type OrderStatusValue } from "@/lib/validation/order";

const styles: Record<OrderStatusValue, string> = {
  NEW: "bg-ice text-primary-dark",
  PREPARING: "bg-[#FFE9D6] text-[#B4520F]",
  READY: "bg-lime text-ink",
  COMPLETED: "bg-mist text-muted",
  CANCELLED: "bg-pink text-[#C53030]",
};

export function StatusBadge({ status }: { status: OrderStatusValue }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${styles[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}
