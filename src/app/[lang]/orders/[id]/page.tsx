import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { getI18n } from "@/i18n/server";
import { NO_INDEX } from "@/lib/seo";
import { OrderStatus } from "./order-status";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.order, robots: NO_INDEX };
}

export default function OrderPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[640px] px-4 py-10 sm:px-6">
        <Suspense>
          <OrderStatus />
        </Suspense>
      </main>
    </>
  );
}
