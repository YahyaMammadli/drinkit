import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { authOptions } from "@/lib/auth/options";

export const metadata: Metadata = { title: "Админка" };

// Админка всегда рендерится по запросу (сессия, свежие данные)
export const instant = false;

export default async function AdminPage() {
  // proxy.ts уже отсёк чужих; повторная проверка — защита на случай изменения matcher
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPERADMIN")) redirect("/");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-6 py-12 lg:px-16">
        <h1 className="text-4xl font-extrabold tracking-[-1px]">Админка</h1>
        <p className="mt-3 text-muted">
          Вы вошли как <b className="text-ink">{session.user.email}</b> · роль {session.user.role}
        </p>
        <p className="mt-6 text-muted">Доска заказов, меню, кофейни и администраторы — следующий этап.</p>
      </main>
    </>
  );
}
