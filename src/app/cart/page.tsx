import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Корзина" };

export default function CartPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[880px] px-4 py-10 sm:px-6">
        <h1 className="text-4xl font-extrabold tracking-[-1px]">Корзина</h1>
        <CartView />
      </main>
    </>
  );
}
