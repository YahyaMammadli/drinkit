import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { OrderStatus } from "./order-status";

export const metadata: Metadata = { title: "Заказ" };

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
