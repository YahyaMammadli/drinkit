import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { DrinkBuilder } from "@/components/home/drink-builder";
import { HomeHero } from "@/components/home/home-hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { MenuShowcase } from "@/components/home/menu-showcase";
import { About, Experience, Faq, FinalCta, Gallery, Marquee, Visit } from "@/components/home/sections";
import { Stats } from "@/components/home/stats";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VerifyBanner } from "@/components/verify-banner";
import { WinterHero } from "@/components/winter/winter-hero";
import { getI18n } from "@/i18n/server";
import { getMenu, getPublicShops } from "@/lib/menu/queries";
import { getMenuSwitches } from "@/lib/menu/switches";
import { absoluteUrl, localizedPath, publicPageMeta, SITE_NAME } from "@/lib/seo";
import { countServedOrders } from "@/lib/site/home";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  return publicPageMeta(locale, "/");
}

const JsonLd = ({ data }: { data: object }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
);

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
  return <JsonLd data={data} />;
}

const loadMenu = cache(getMenu);
const loadShops = cache(getPublicShops);

async function LiveMenu() {
  await connection();
  const { locale } = await getI18n();
  const [menu, shops, orders] = await Promise.all([loadMenu(locale), loadShops(locale), countServedOrders()]);
  const drinks = menu.reduce((n, c) => n + c.products.length, 0);
  return (
    <>
      <Stats drinks={drinks} shops={shops.length} orders={orders} />
      <MenuShowcase menu={menu} />
    </>
  );
}

async function LiveVisit() {
  await connection();
  const { locale } = await getI18n();
  const shops = await loadShops(locale);
  const data = {
    "@context": "https://schema.org",
    "@graph": shops.map((s) => ({
      "@type": "CafeOrCoffeeShop",
      "@id": `${absoluteUrl("/")}#shop-${s.id}`,
      name: s.name,
      address: s.address,
      servesCuisine: "Coffee",
      url: absoluteUrl(localizedPath(locale, "/")),
      parentOrganization: { "@id": `${absoluteUrl("/")}#org` },
    })),
  };
  return (
    <>
      {shops.length > 0 && <JsonLd data={data} />}
      <Visit shops={shops} />
    </>
  );
}

const Placeholder = ({ h }: { h: string }) => (
  <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14"><div className={`${h} w-full animate-pulse rounded-[6px] bg-card`} /></div>
);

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
      <Marquee />
      <About />
      <Suspense fallback={<Placeholder h="h-[720px]" />}>
        <LiveMenu />
      </Suspense>
      <DrinkBuilder />
      <HowItWorks />
      <Experience />
      <Gallery />
      <Suspense fallback={<Placeholder h="h-80" />}>
        <LiveVisit />
      </Suspense>
      <Faq />
      <FinalCta />
      <SiteFooter />
    </>
  );
}
