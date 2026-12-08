import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DrinkBuilder } from "@/components/home/drink-builder";
import { HomeHero } from "@/components/home/home-hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Popular } from "@/components/home/popular";
import { Faq, Intro, Quality, Shops } from "@/components/home/sections";
import { Stats } from "@/components/home/stats";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VerifyBanner } from "@/components/verify-banner";
import { WinterHero } from "@/components/winter/winter-hero";
import { getI18n } from "@/i18n/server";
import { getMenu, getPublicShops } from "@/lib/menu/queries";
import { getMenuSwitches } from "@/lib/menu/switches";
import { absoluteUrl, localizedPath, publicPageMeta, SITE_NAME } from "@/lib/seo";
import { countServedOrders, pickPopular } from "@/lib/site/home";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  return publicPageMeta(locale, "/");
}

async function StructuredData() {
  const { locale, d } = await getI18n();
  const home = absoluteUrl(localizedPath(locale, "/"));
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${absoluteUrl("/")}#org`, name: SITE_NAME, url: absoluteUrl("/"), logo: absoluteUrl("/icon.png") },
      { "@type": "WebSite", name: SITE_NAME, url: home, inLanguage: locale, description: d.meta.description, publisher: { "@id": `${absoluteUrl("/")}#org` } },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

async function LiveBlocks() {
  await connection();
  const { locale } = await getI18n();
  const [menu, shops, orders] = await Promise.all([getMenu(locale), getPublicShops(), countServedOrders()]);
  const drinks = menu.reduce((n, c) => n + c.products.length, 0);
  return (
    <>
      <Popular products={pickPopular(menu)} />
      <Stats drinks={drinks} shops={shops.length} orders={orders} />
      <Quality />
      <Shops shops={shops} />
    </>
  );
}

async function LiveWinterHero() {
  await connection();
  const switches = await getMenuSwitches();
  return <WinterHero winterMenu={switches.WINTER} />;
}

export default function Home() {
  return (
    <>
      <StructuredData />
      <SiteHeader />
      <VerifyBanner />
      <HomeHero />
      <Suspense fallback={<WinterHero winterMenu={false} />}>
        <LiveWinterHero />
      </Suspense>
      <Intro />
      <HowItWorks />
      <DrinkBuilder />
      <Suspense fallback={<div className="mx-auto h-96 w-full max-w-[1280px] px-6 py-20 lg:px-16"><div className="size-full animate-pulse rounded-[48px] bg-card" /></div>}>
        <LiveBlocks />
      </Suspense>
      <Faq />
      <SiteFooter />
    </>
  );
}
