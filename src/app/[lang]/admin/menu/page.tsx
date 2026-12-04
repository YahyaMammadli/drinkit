import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { MenuAdmin } from "./menu-admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminMenu };
}

/** Позиции меню, цены, опции, фото и стоп-лист (ADMIN и SUPERADMIN). */
export default function AdminMenuPage() {
  return <MenuAdmin />;
}
