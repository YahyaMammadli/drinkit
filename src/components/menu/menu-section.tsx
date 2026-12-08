import { connection } from "next/server";
import { getI18n } from "@/i18n/server";
import { getMenu } from "@/lib/menu/queries";
import { MenuView } from "./menu-view";

export async function MenuSection() {
  await connection();
  const { locale } = await getI18n();
  const menu = await getMenu(locale);
  return <MenuView menu={menu} />;
}

export function MenuSkeleton() {
  return (
    <div className="mt-12 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse rounded-[4px] bg-card" />
      ))}
    </div>
  );
}
