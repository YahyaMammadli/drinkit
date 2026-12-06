"use client";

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
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-4 px-4 sm:gap-6 sm:px-6 lg:px-16">
        <Logo light />
        <nav className="hidden flex-1 justify-center gap-8 text-[15px] font-semibold md:flex">
          <Link href={`${href("/")}#menu`}>{d.common.menu}</Link>
          {status === "authenticated" && <Link href={href("/profile")} className="opacity-70 hover:opacity-100">{d.common.myOrders}</Link>}
          {isStaff && <Link href={href("/admin")} className="opacity-70 hover:opacity-100">{d.common.admin}</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SettingsMenu />
          <Button asChild variant="onBrand" size="sm">
            <Link href={href("/cart")}>{d.common.cart}{hydrated && count > 0 ? ` ${count}` : ""}</Link>
          </Button>
          {status === "authenticated" && user ? (
            <>
              <Button asChild variant="onBrand" size="sm" className="md:hidden">
                <Link href={href("/profile")}>{d.common.profile}</Link>
              </Button>
              <Button variant="white" size="sm" className="hidden sm:inline-flex" onClick={() => signOut({ callbackUrl: href("/") })}>
                {d.common.logout}
              </Button>
            </>
          ) : (
            <Button asChild variant="white" size="sm">
              <Link href={href("/login")}>{d.common.login}</Link>
            </Button>
          )}
        </div>
      </div>
      <Garland className="absolute inset-x-0 top-full" />
    </header>
  );
}
