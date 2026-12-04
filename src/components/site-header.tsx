"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Logo } from "@/components/ui/logo";
import { cartTotals, useCart, useHydrated } from "@/stores/cart";

export function SiteHeader() {
  const { data, status } = useSession();
  const hydrated = useHydrated();
  const { count } = cartTotals(useCart((s) => s.lines));
  const user = data?.user;
  const isStaff = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  return (
    <header className="bg-primary text-white">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-6 px-6 lg:px-16">
        <Logo light />
        <nav className="hidden flex-1 justify-center gap-8 text-[15px] font-semibold md:flex">
          <Link href="/#menu">Меню</Link>
          {status === "authenticated" && <Link href="/profile" className="opacity-70 hover:opacity-100">Мои заказы</Link>}
          {isStaff && <Link href="/admin" className="opacity-70 hover:opacity-100">Админка</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Link href="/cart" className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">
            Корзина{hydrated && count > 0 ? ` ${count}` : ""}
          </Link>
          {status === "authenticated" && user ? (
            <>
              <Link href="/profile" className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25 md:hidden">
                Профиль
              </Link>
              <button onClick={() => signOut({ callbackUrl: "/" })}
                className="hidden rounded-full bg-white px-5 py-2 text-sm font-bold text-primary sm:block">
                Выйти
              </button>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-white px-5 py-2 text-sm font-bold text-primary">Войти</Link>
          )}
        </div>
      </div>
    </header>
  );
}
