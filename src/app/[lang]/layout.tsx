import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { HeadInitScript } from "@/components/head-init-script";
import { Providers } from "@/components/providers";
import { LOCALES } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { SEASON_INIT_SCRIPT } from "@/lib/season";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "../globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "latin-ext", "cyrillic"] });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await getI18n();
  return { title: { default: d.meta.title, template: "%s · drinkit" }, description: d.meta.description };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, d } = await getI18n();
  return (
    <html lang={locale} className={`${onest.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Тема до первой отрисовки — без мигания светлой темы */}
        <HeadInitScript code={`${THEME_INIT_SCRIPT};${SEASON_INIT_SCRIPT}`} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Providers locale={locale} d={d}>{children}</Providers>
      </body>
    </html>
  );
}
