"use client";

import { MenuIcon, ShoppingBagIcon, UserIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { type CSSProperties, useRef, useState } from "react";
import { SettingsMenu } from "@/components/settings-menu";
import { Logo } from "@/components/ui/logo";
import { Garland } from "@/components/winter/garland";
import { useI18n } from "@/i18n/client";
import { useLiquidScroll } from "@/lib/use-liquid-scroll";
import { cn } from "@/lib/utils";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";

const glass = "liquid-glass inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold";
const wave = (i: number) => ({ "--glass-i": i }) as CSSProperties;

export function SiteHeader() {
  const { d, href } = useI18n();
  const { data, status } = useSession();
  const hydrated = useHydrated();
  const { count } = cartTotals(useCart((s) => s.lines));
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useLiquidScroll(ref);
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
    <header ref={ref} className="sticky top-0 z-40 text-ink winter:text-white">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-3 px-4 sm:gap-4 sm:px-8 lg:px-14">
        <div className="liquid-glass rounded-full p-1 sm:pr-4" style={wave(0)}>
          <Logo compact seasonal />
        </div>
        <nav aria-label={d.footer.nav} className="flex flex-1 justify-center max-lg:hidden">
          <div className="liquid-glass flex h-11 items-center gap-1 rounded-full px-1.5 text-[15px] font-semibold" style={wave(1)}>
            {links.map((l) => (
              <Link key={l.href} href={l.href}
                className="rounded-full px-4 py-2 transition-colors hover:bg-white/45 dark:hover:bg-white/10 winter:hover:bg-white/10">
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="contents" style={wave(2)}>
            <SettingsMenu tone="glass" />
          </div>
          <Link href={href("/cart")} aria-label={d.common.cart} style={wave(5)} className={cn(glass, "liquid-glass-tint max-sm:px-3")}>
            <ShoppingBagIcon className="size-4" aria-hidden />
            <span className="max-sm:hidden">{d.common.cart}</span>
            {hydrated && count > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-lime px-1.5 text-xs text-coal">{count}</span>}
          </Link>
          {signedIn ? (
            <>
              <Link href={href("/profile")} aria-label={d.common.profile} style={wave(6)} className={cn(glass, "px-3 lg:hidden")}>
                <UserIcon className="size-4" aria-hidden />
              </Link>
              <button type="button" onClick={() => signOut({ callbackUrl: href("/") })} style={wave(6)} className={cn(glass, "hidden sm:inline-flex")}>
                {d.common.logout}
              </button>
            </>
          ) : (
            <Link href={href("/login")} aria-label={d.common.login} style={wave(6)} className={cn(glass, "max-sm:px-3")}>
              <UserIcon className="size-4 sm:hidden" aria-hidden />
              <span className="max-sm:hidden">{d.common.login}</span>
            </Link>
          )}
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="site-nav" aria-label={d.footer.nav}
            style={wave(7)} className={cn(glass, "px-3 lg:hidden")}>
            {open ? <XIcon className="size-4" aria-hidden /> : <MenuIcon className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
      <nav id="site-nav" aria-label={d.footer.nav} hidden={!open}
        className="mx-3 rounded-[22px] border border-white/40 bg-background/80 px-5 pt-3 pb-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)] backdrop-blur-2xl backdrop-saturate-150 sm:mx-8 lg:hidden dark:border-white/10 winter:border-white/15 winter:bg-night/80">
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
