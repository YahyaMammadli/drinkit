import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { CategoriesAdmin } from "./categories-admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminCategories };
}

export default function AdminCategoriesPage() {
  return <CategoriesAdmin />;
}
