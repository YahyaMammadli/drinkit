import type { Metadata } from "next";
import { Suspense } from "react";
import { DisplayTitle, SectionLabel } from "@/components/home/editorial";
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
      <section id="menu" className="mx-auto w-full max-w-[1440px] px-5 pt-16 pb-32 sm:px-8 lg:px-14">
        <SectionLabel index={2} label={d.home.editorial.menu.label} />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_minmax(0,420px)] lg:items-end lg:gap-16">
          <DisplayTitle as="h1">{d.home.menuTitle}</DisplayTitle>
          <p className="text-lg leading-relaxed text-muted-foreground">{d.home.editorial.menu.text}</p>
        </div>
        <Suspense fallback={<MenuSkeleton />}>
          <MenuSection />
        </Suspense>
      </section>
      <SiteFooter />
    </>
  );
}
