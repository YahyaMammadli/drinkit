import { Suspense } from "react";
import { MenuSection, MenuSkeleton } from "@/components/menu/menu-section";
import { SiteHeader } from "@/components/site-header";
import { VerifyBanner } from "@/components/verify-banner";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <VerifyBanner />
      <section className="rounded-b-[48px] bg-primary text-white">
        <div className="mx-auto max-w-[1280px] px-6 pt-20 pb-24 lg:px-16">
          <h1 className="max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-[-2px] md:text-[76px]">
            Кофе, который ждёт тебя сам
          </h1>
          <p className="mt-5 text-lg opacity-75">Закажи на сайте — заберёшь без очереди через 5 минут</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#menu" className="rounded-full bg-white px-8 py-4 font-bold text-primary">Открыть меню</a>
          </div>
        </div>
      </section>
      <section id="menu" className="mx-auto w-full max-w-[1280px] px-6 pt-16 pb-32 lg:px-16">
        <h2 className="text-4xl font-extrabold tracking-[-1px]">Меню</h2>
        <Suspense fallback={<MenuSkeleton />}>
          <MenuSection />
        </Suspense>
      </section>
    </>
  );
}
