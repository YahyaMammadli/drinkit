import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { AdminsAdmin } from "./admins-admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminAdmins };
}

export default function Page() {
  return <AdminsAdmin />;
}
