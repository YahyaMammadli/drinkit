import type { Metadata } from "next";
import { PageHead } from "@/components/admin/ui";
import { getI18n } from "@/i18n/server";
import { CurrenciesEditor } from "./currencies-editor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.currencies };
}

/** Доступ — только SUPERADMIN (proxy.ts + проверка в API). */
export default async function CurrenciesPage() {
  const { d } = await getI18n();
  return (
    <div className="max-w-[720px]">
      <PageHead title={d.admin.currencies.title} subtitle={d.admin.currencies.text} />
      <CurrenciesEditor />
    </div>
  );
}
