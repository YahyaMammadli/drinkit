import { Suspense } from "react";
import { MenuSection, MenuSkeleton } from "@/components/menu/menu-section";
import { SiteHeader } from "@/components/site-header";
import { VerifyBanner } from "@/components/verify-banner";
import { WinterHero } from "@/components/winter/winter-hero";
import { getI18n } from "@/i18n/server";

export default async function Home() {
  const { d } = await getI18n();
  return (
    <>
      <SiteHeader />
      <VerifyBanner />
      <section className="rounded-b-[48px] bg-primary text-white winter:hidden">
        <div className="mx-auto max-w-[1280px] px-6 pt-20 pb-24 lg:px-16">
          <h1 className="max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-[-2px] md:text-[76px]">{d.home.heroTitle}</h1>
          <p className="mt-5 text-lg opacity-75">{d.home.heroText}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#menu" className="rounded-full bg-white px-8 py-4 font-bold text-primary">{d.common.openMenu}</a>
          </div>
        </div>
      </section>
      <WinterHero />
      <section id="menu" className="mx-auto w-full max-w-[1280px] px-6 pt-16 pb-32 lg:px-16">
        <h2 className="text-4xl font-extrabold tracking-[-1px]">{d.home.menuTitle}</h2>
        <Suspense fallback={<MenuSkeleton />}>
          <MenuSection />
        </Suspense>
      </section>
    </>
  );
}
