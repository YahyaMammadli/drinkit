import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import { HeadInitScript } from "@/components/head-init-script";
import { Providers } from "@/components/providers";
import { LOCALES } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { SEASON_INIT_SCRIPT } from "@/lib/season";
import { BRAND_COLOR, SITE_NAME, SITE_URL, ogLocale, siteVerification } from "@/lib/seo";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "../globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "latin-ext", "cyrillic"] });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, d } = await getI18n();
  return {
    metadataBase: SITE_URL,
    title: { default: d.meta.title, template: `%s · ${SITE_NAME}` },
    description: d.meta.description,
    applicationName: SITE_NAME,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: d.meta.title,
      description: d.meta.description,
      locale: ogLocale(locale),
      alternateLocale: LOCALES.filter((l) => l !== locale).map(ogLocale),
    },
    twitter: { card: "summary_large_image", title: d.meta.title, description: d.meta.description },
    formatDetection: { telephone: false },
    verification: siteVerification(),
  };
}

export const viewport: Viewport = { themeColor: BRAND_COLOR };

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, d } = await getI18n();
  return (
    <html lang={locale} className={`${onest.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <HeadInitScript code={`${THEME_INIT_SCRIPT};${SEASON_INIT_SCRIPT}`} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Providers locale={locale} d={d}>{children}</Providers>
      </body>
    </html>
  );
}
