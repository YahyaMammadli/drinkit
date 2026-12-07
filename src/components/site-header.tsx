"use client";

import { CoffeeIcon, LogInIcon, ShoppingBagIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { SettingsMenu } from "@/components/settings-menu";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { Garland } from "@/components/winter/garland";
import { useI18n } from "@/i18n/client";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";

export function SiteHeader() {
  const { d, href } = useI18n();
  const { data, status } = useSession();
  const hydrated = useHydrated();
  const { count } = cartTotals(useCart((s) => s.lines));
  const user = data?.user;
  const isStaff = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  return (
    <header className="relative z-30 bg-primary text-white winter:bg-night">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-3 px-3 sm:gap-6 sm:px-6 lg:px-16">
        <Logo light compact />
        <nav className="hidden flex-1 justify-center gap-8 text-[15px] font-semibold md:flex">
          <Link href={href("/menu")}>{d.common.menu}</Link>
          {status === "authenticated" && <Link href={href("/profile")} className="opacity-70 hover:opacity-100">{d.common.myOrders}</Link>}
          {isStaff && <Link href={href("/admin")} className="opacity-70 hover:opacity-100">{d.common.admin}</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <SettingsMenu />
          <Button asChild variant="onBrand" size="sm" className="px-3 md:hidden">
            <Link href={href("/menu")} aria-label={d.common.menu}><CoffeeIcon className="size-4" aria-hidden /></Link>
          </Button>
          <Button asChild variant="onBrand" size="sm" className="max-sm:px-3">
            <Link href={href("/cart")} aria-label={d.common.cart}>
              <ShoppingBagIcon className="size-4 sm:hidden" aria-hidden />
              <span className="max-sm:hidden">{d.common.cart}</span>
              {hydrated && count > 0 ? ` ${count}` : ""}
            </Link>
          </Button>
          {status === "authenticated" && user ? (
            <>
              <Button asChild variant="onBrand" size="sm" className="max-sm:px-3 md:hidden">
                <Link href={href("/profile")} aria-label={d.common.profile}>
                  <UserIcon className="size-4 sm:hidden" aria-hidden />
                  <span className="max-sm:hidden">{d.common.profile}</span>
                </Link>
              </Button>
              <Button variant="white" size="sm" className="hidden sm:inline-flex" onClick={() => signOut({ callbackUrl: href("/") })}>
                {d.common.logout}
              </Button>
            </>
          ) : (
            <Button asChild variant="white" size="sm" className="max-[380px]:px-3">
              <Link href={href("/login")} aria-label={d.common.login}>
                <LogInIcon className="size-4 min-[381px]:hidden" aria-hidden />
                <span className="max-[380px]:hidden">{d.common.login}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>
      <Garland className="absolute inset-x-0 top-full" />
    </header>
  );
}
