import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getI18n } from "@/i18n/server";
import { NO_INDEX } from "@/lib/seo";
import { CartView } from "./cart-view";
import { SnowflakeIcon } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.cart, robots: NO_INDEX };
}

export default async function CartPage() {
  const { d } = await getI18n();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[880px] px-4 py-10 sm:px-6">
        <h1 className="flex items-center gap-3 text-4xl font-extrabold tracking-[-1px]">
          {d.cart.title}
          <SnowflakeIcon aria-hidden className="hidden size-8 animate-[spin_14s_linear_infinite] text-primary winter:block" />
        </h1>
        <CartView />
      </main>
    </>
  );
}
