"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Suspense, type ReactNode } from "react";
import { ArrowLeftIcon, ChartColumnIcon, ClipboardListIcon, CoffeeIcon, CoinsIcon, ContactIcon, HistoryIcon, LayersIcon, LogOutIcon, PaletteIcon, SnowflakeIcon, StoreIcon, UsersIcon } from "lucide-react";
import { AlertsToggle, OrderAlertsProvider, usePendingCount } from "@/components/admin/order-alerts";
import { AdminWinterBanner } from "@/components/admin/winter-banner";
import { SettingsMenu } from "@/components/settings-menu";
import { Garland } from "@/components/winter/garland";
import { useI18n } from "@/i18n/client";

type Item = { path: string; label: string; icon: ReactNode; /** Показывать счётчик новых заказов */ badge?: boolean };

function Nav({ items, superItems, active }: { items: Item[]; superItems: Item[]; active: string | null }) {
  const { d, t, href } = useI18n();
  const pending = usePendingCount();
  const link = (it: Item) => {
    const on = active === it.path;
    const count = it.badge ? pending : 0;
    return (
      <Link
        key={it.path}
        href={href(it.path)}
        aria-current={on ? "page" : undefined}
        className={`flex shrink-0 items-center gap-2.5 rounded-[12px] px-4 py-2.5 text-sm transition-colors ${
          on ? "bg-primary font-semibold text-white" : "text-white/65 hover:bg-white/8 hover:text-white"
        }`}
      >
        {it.icon}
        {it.label}
        {count > 0 && (
          <span
            aria-label={t(d.admin.nav.newOrders, { count })}
            className="ml-auto grid h-5 min-w-5 animate-pulse place-items-center rounded-full bg-lime px-1.5 text-[11px] font-extrabold text-coal"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    );
  };
  return (
    <nav aria-label={d.admin.nav.open} className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map(link)}
      {superItems.length > 0 && (
        <>
          <span className="mt-4 mb-1 ml-1.5 hidden text-[11px] font-bold tracking-[0.4px] text-white/35 lg:block">{d.admin.nav.superadmin}</span>
          {superItems.map(link)}
        </>
      )}
    </nav>
  );
}

/** Активный пункт меню по адресу. usePathname — внутри Suspense, чтобы не мешать пререндеру. */
function ActiveNav(props: { items: Item[]; superItems: Item[] }) {
  const pathname = usePathname();
  const path = pathname.replace(/^\/[a-z]{2}/, "") || "/";
  const all = [...props.items, ...props.superItems];
  // Самое длинное совпадение: /admin/menu важнее /admin
  const active = all
    .filter((it) => path === it.path || path.startsWith(`${it.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.path ?? null;
  return <Nav {...props} active={active} />;
}

/** Каркас админки: тёмная боковая панель (на телефоне — полоса сверху) и контент. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { d, href } = useI18n();
  const { data } = useSession();
  const user = data?.user;
  const n = d.admin.nav;
  const icon = "size-4 shrink-0";

  const items: Item[] = [
    { path: "/admin", label: n.orders, icon: <ClipboardListIcon className={icon} />, badge: true },
    { path: "/admin/history", label: n.history, icon: <HistoryIcon className={icon} /> },
    { path: "/admin/analytics", label: n.analytics, icon: <ChartColumnIcon className={icon} /> },
    { path: "/admin/menu", label: n.menu, icon: <CoffeeIcon className={icon} /> },
    { path: "/admin/categories", label: n.categories, icon: <LayersIcon className={icon} /> },
  ];
  const superItems: Item[] =
    user?.role === "SUPERADMIN"
      ? [
          { path: "/admin/shops", label: n.shops, icon: <StoreIcon className={icon} /> },
          { path: "/admin/customers", label: n.customers, icon: <ContactIcon className={icon} /> },
          { path: "/admin/admins", label: n.admins, icon: <UsersIcon className={icon} /> },
          { path: "/admin/currencies", label: n.currencies, icon: <CoinsIcon className={icon} /> },
          { path: "/admin/design", label: n.design, icon: <PaletteIcon className={icon} /> },
        ]
      : [];

  return (
    <OrderAlertsProvider>
      <div className="min-h-dvh bg-background lg:flex">
        <aside className="relative flex flex-col gap-3 bg-coal px-3 py-3 text-white winter:bg-[linear-gradient(180deg,#0d1650,#151b3a_40%,#222222)] winter:pt-7 lg:winter:pt-9 lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:gap-1 lg:px-4 lg:py-6">
          <Garland className="absolute inset-x-0 top-0" />
          <div className="flex items-center justify-between gap-3 px-1.5 lg:mb-5">
            <Link href={href("/admin")} className="flex items-center gap-2.5 text-lg font-extrabold">
              <span className="grid size-7 place-items-center rounded-full bg-primary">
                <SnowflakeIcon className="hidden size-4 winter:block" aria-hidden />
              </span>
              drinkit admin
            </Link>
            <Link href={href("/")} className="flex items-center gap-1 text-sm text-white/65 hover:text-white lg:hidden">
              <ArrowLeftIcon className="size-4" /> {n.toSite}
            </Link>
          </div>
          <Suspense fallback={<Nav items={items} superItems={superItems} active={null} />}>
            <ActiveNav items={items} superItems={superItems} />
          </Suspense>

          <div className="mt-auto hidden flex-col gap-2 lg:flex">
            <Link href={href("/")} className="flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-sm text-white/65 hover:bg-white/8 hover:text-white">
              <ArrowLeftIcon className="size-4" /> {n.toSite}
            </Link>
            {user && (
              <div className="flex items-center gap-2.5 rounded-[14px] bg-white/8 p-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#5E74F6] text-sm font-bold">
                  {(user.name ?? user.email ?? "?").slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[13px]">{user.name}</b>
                  <span className="text-[11px] text-lime">{d.admin.roles[user.role]}</span>
                </div>
                <button
                  type="button"
                  aria-label={n.logout}
                  title={n.logout}
                  onClick={() => signOut({ callbackUrl: href("/login") })}
                  className="rounded-full p-1.5 text-white/65 hover:bg-white/10 hover:text-white"
                >
                  <LogOutIcon className="size-4" />
                </button>
              </div>
            )}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-end gap-2 px-4 pt-4 sm:px-8">
            <AlertsToggle />
            <SettingsMenu tone="dark" />
          </div>
          <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 pt-2 pb-12 sm:px-8">
            <AdminWinterBanner name={user?.name} />
            {children}
          </main>
        </div>
      </div>
    </OrderAlertsProvider>
  );
}
