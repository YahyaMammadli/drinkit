import { connection } from "next/server";
import { getI18n } from "@/i18n/server";
import { getMenu } from "@/lib/menu/queries";
import { MenuView } from "./menu-view";

/** Меню читается на каждый запрос: стоп-лист должен обновляться сразу. */
export async function MenuSection() {
  await connection();
  const { locale } = await getI18n();
  const menu = await getMenu(locale);
  return <MenuView menu={menu} />;
}

export function MenuSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-72 animate-pulse rounded-[28px] bg-card" />
      ))}
    </div>
  );
}
