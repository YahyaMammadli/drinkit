import { cacheLife } from "next/cache";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { SnowCap } from "@/components/winter/snow-cap";
import { format } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const { d, href } = await getI18n();
  const e = d.home.editorial.nav;
  const home = href("");
  const links = [
    { href: home, label: d.footer.home },
    { href: `${home}#about`, label: e.about },
    { href: href("/menu"), label: d.common.menu },
    { href: `${home}#gallery`, label: e.gallery },
    { href: `${home}#visit`, label: e.visit },
    { href: href("/cart"), label: d.common.cart },
    { href: href("/profile"), label: d.common.profile },
  ];
  return (
    <footer className="grain relative mt-auto overflow-hidden bg-coal text-white dark:bg-[#0b0d12] winter:bg-night">
      <SnowCap seasonal className="h-6" />
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pt-20 pb-10 sm:px-8 md:grid-cols-[1.3fr_1fr] lg:px-14">
        <div>
          <Logo light />
          <p className="mt-6 max-w-sm text-lg leading-relaxed text-white/65">{d.footer.tagline}</p>
          <Link href={href("/menu")} className="group mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-white pr-1.5 pl-6 font-bold text-coal transition-colors hover:bg-lime">
            {d.common.openMenu}
            <span className="grid size-9 place-items-center rounded-full bg-primary text-white transition-transform duration-500 group-hover:rotate-[-45deg]">
              <ArrowRightIcon className="size-4" aria-hidden />
            </span>
          </Link>
        </div>
        <nav aria-label={d.footer.nav}>
          <p className="text-[11px] font-bold tracking-[0.16em] text-white/50 uppercase">{d.footer.nav}</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-lg font-semibold">
            {links.map((l) => (
              <li key={l.href}><Link href={l.href} className="link-sweep">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <p aria-hidden className="pointer-events-none mx-auto max-w-[1440px] px-3 text-[clamp(5rem,23vw,22rem)] leading-[0.78] font-extrabold tracking-[-0.07em] text-white/[0.06] select-none sm:px-6 lg:px-12">
        drinkit
      </p>
      <p className="mx-auto max-w-[1440px] border-t border-white/10 px-5 py-6 text-sm text-white/50 sm:px-8 lg:px-14">
        {format(d.footer.rights, { year: await currentYear() })}
      </p>
    </footer>
  );
}
