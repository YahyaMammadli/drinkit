import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { CustomersView } from "./customers-view";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminCustomers };
}

export default function Page() {
  return <CustomersView />;
}
