import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { OrdersBoard } from "./orders-board";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.admin };
}

export default function AdminOrdersPage() {
  return <OrdersBoard />;
}
