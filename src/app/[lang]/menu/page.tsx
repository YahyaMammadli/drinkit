import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuSection, MenuSkeleton } from "@/components/menu/menu-section";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VerifyBanner } from "@/components/verify-banner";
import { getI18n } from "@/i18n/server";
import { publicPageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, d } = await getI18n();
  return { title: d.meta.menu, ...publicPageMeta(locale, "/menu") };
}

export default async function MenuPage() {
  const { d } = await getI18n();
  return (
    <>
      <SiteHeader />
      <VerifyBanner />
      <section id="menu" className="mx-auto w-full max-w-[1280px] px-6 pt-12 pb-32 lg:px-16">
        <h1 className="text-5xl font-extrabold tracking-[-2px] md:text-6xl">{d.home.menuTitle}</h1>
        <Suspense fallback={<MenuSkeleton />}>
          <MenuSection />
        </Suspense>
      </section>
      <SiteFooter />
    </>
  );
}
