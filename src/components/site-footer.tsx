import { cacheLife } from "next/cache";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { SnowCap } from "@/components/winter/snow-cap";
import { format } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

/** Год для копирайта: читается один раз и кешируется (время нельзя читать во время пререндера). */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/** Подвал главной и меню. */
export async function SiteFooter() {
  const { d, href } = await getI18n();
  const links = [
    { href: href(""), label: d.footer.home },
    { href: href("/menu"), label: d.common.menu },
    { href: href("/cart"), label: d.common.cart },
    { href: href("/profile"), label: d.common.profile },
  ];
  return (
    <footer className="relative mt-auto overflow-hidden rounded-t-[48px] bg-card">
      <SnowCap seasonal className="h-6" />
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr] lg:px-16">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-muted-foreground">{d.footer.tagline}</p>
        </div>
        <nav aria-label={d.footer.nav}>
          <p className="text-sm font-semibold text-muted-foreground">{d.footer.nav}</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 font-semibold">
            {links.map((l) => (
              <li key={l.href}><Link href={l.href} className="hover:text-primary">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-[1280px] border-t border-line px-6 py-6 text-sm text-muted-foreground lg:px-16">
        {format(d.footer.rights, { year: await currentYear() })}
      </p>
    </footer>
  );
}
