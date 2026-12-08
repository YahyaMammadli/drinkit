"use client";

import { MenuIcon, ShoppingBagIcon, UserIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { SettingsMenu } from "@/components/settings-menu";
import { Logo } from "@/components/ui/logo";
import { Garland } from "@/components/winter/garland";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";

const pill = "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors";
const quiet = cn(pill, "bg-surface text-ink shadow-card hover:bg-ice winter:bg-white/12 winter:text-white winter:shadow-none winter:hover:bg-white/20");

export function SiteHeader() {
  const { d, href } = useI18n();
  const { data, status } = useSession();
  const hydrated = useHydrated();
  const { count } = cartTotals(useCart((s) => s.lines));
  const [open, setOpen] = useState(false);
  const user = data?.user;
  const signedIn = status === "authenticated" && Boolean(user);
  const isStaff = user?.role === "ADMIN" || user?.role === "SUPERADMIN";
  const e = d.home.editorial.nav;
  const home = href("");

  const links = [
    { href: `${home}#about`, label: e.about },
    { href: href("/menu"), label: e.menu },
    { href: `${home}#gallery`, label: e.gallery },
    { href: `${home}#visit`, label: e.visit },
    ...(signedIn ? [{ href: href("/profile"), label: d.common.myOrders }] : []),
    ...(isStaff ? [{ href: href("/admin"), label: d.common.admin }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-background/85 backdrop-blur-xl winter:border-white/10 winter:bg-night/95 winter:text-white">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-3 px-4 sm:gap-6 sm:px-8 lg:px-14">
        <Logo compact seasonal />
        <nav aria-label={d.footer.nav} className="hidden flex-1 justify-center gap-8 text-[15px] font-semibold lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="link-sweep py-1">{l.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <SettingsMenu tone="seasonal" />
          <Link href={href("/cart")} aria-label={d.common.cart} className={cn(pill, "bg-primary text-white shadow-primary hover:bg-primary-dark max-sm:px-3")}>
            <ShoppingBagIcon className="size-4" aria-hidden />
            <span className="max-sm:hidden">{d.common.cart}</span>
            {hydrated && count > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-lime px-1.5 text-xs text-coal">{count}</span>}
          </Link>
          {signedIn ? (
            <>
              <Link href={href("/profile")} aria-label={d.common.profile} className={cn(quiet, "px-3 lg:hidden")}>
                <UserIcon className="size-4" aria-hidden />
              </Link>
              <button type="button" onClick={() => signOut({ callbackUrl: href("/") })} className={cn(quiet, "hidden sm:inline-flex")}>
                {d.common.logout}
              </button>
            </>
          ) : (
            <Link href={href("/login")} aria-label={d.common.login} className={cn(quiet, "max-sm:px-3")}>
              <UserIcon className="size-4 sm:hidden" aria-hidden />
              <span className="max-sm:hidden">{d.common.login}</span>
            </Link>
          )}
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="site-nav" aria-label={d.footer.nav}
            className={cn(quiet, "px-3 lg:hidden")}>
            {open ? <XIcon className="size-4" aria-hidden /> : <MenuIcon className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
      <nav id="site-nav" aria-label={d.footer.nav} hidden={!open}
        className="border-t border-line/70 bg-background px-4 pt-4 pb-8 sm:px-8 lg:hidden winter:border-white/10 winter:bg-night">
        <ul className="flex flex-col">
          {links.map((l, i) => (
            <li key={l.href} className="border-b border-line/70 winter:border-white/10">
              <Link href={l.href} onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 py-4 text-3xl font-extrabold tracking-[-0.04em] animate-in fade-in-0 slide-in-from-top-2 fill-mode-backwards"
                style={{ animationDelay: `${i * 50}ms` }}>
                <span className="text-xs font-bold tabular-nums text-primary winter:text-gold">{String(i + 1).padStart(2, "0")}</span>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Garland className="absolute inset-x-0 top-full" />
    </header>
  );
}
