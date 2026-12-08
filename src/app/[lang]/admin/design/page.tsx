import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { DesignAdmin } from "./design-admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminDesign };
}

export default function DesignPage() {
  return <DesignAdmin />;
}
