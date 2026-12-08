import "server-only";
import { db } from "@/lib/db";

export function countServedOrders() {
  return db.order.count({ where: { status: "COMPLETED" } });
}
