"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Logo } from "@/components/ui/logo";

export function SiteHeader() {
  const { data, status } = useSession();
  const user = data?.user;
  const isStaff = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  return (
    <header className="bg-primary text-white">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-8 px-6 lg:px-16">
        <Logo light />
        <nav className="hidden flex-1 justify-center gap-8 text-[15px] font-semibold md:flex">
          <Link href="/">Меню</Link>
          {isStaff && <Link href="/admin" className="opacity-70 hover:opacity-100">Админка</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {status === "authenticated" && user ? (
            <>
              <span className="hidden text-sm opacity-80 sm:inline">{user.name}</span>
              <button onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded-full bg-white/15 px-5 py-2 text-sm font-semibold hover:bg-white/25">
                Выйти
              </button>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-white px-6 py-2 text-sm font-bold text-primary">Войти</Link>
          )}
        </div>
      </div>
    </header>
  );
}
