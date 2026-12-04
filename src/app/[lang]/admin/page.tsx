import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { OrdersBoard } from "./orders-board";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.admin };
}

/** Доска заказов кофейни. Данные — /api/admin/orders с опросом раз в 5 секунд. */
export default function AdminOrdersPage() {
  return <OrdersBoard />;
}
