"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Suspense, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeftIcon, ChartColumnIcon, ClipboardListIcon, CoffeeIcon, CoinsIcon, ContactIcon, HistoryIcon, LayersIcon, LogOutIcon, MenuIcon, PaletteIcon, SnowflakeIcon, StoreIcon, UsersIcon, XIcon } from "lucide-react";
import { NotificationsMenu } from "@/components/admin/notifications-menu";
import { OrderAlertsProvider, usePendingCount } from "@/components/admin/order-alerts";
import { ResizeHandle, SIDEBAR, useSidebarWidth } from "@/components/admin/sidebar-resize";
import { AdminWinterBanner } from "@/components/admin/winter-banner";
import { SettingsMenu } from "@/components/settings-menu";
import { Garland } from "@/components/winter/garland";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

type Item = { path: string; label: string; icon: ReactNode; /** Показывать счётчик новых заказов */ badge?: boolean };

type NavProps = {
  items: Item[];
  superItems: Item[];
  /** Закрыть бургер-меню после перехода */
  onNavigate?: () => void;
  /** Панель схлопнута до иконок (только на широких экранах) */
  collapsed?: boolean;
};

function Nav({ items, superItems, active, onNavigate, collapsed }: NavProps & { active: string | null }) {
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
        onClick={onNavigate}
        title={collapsed ? it.label : undefined}
        className={cn(
          "relative flex shrink-0 items-center gap-2.5 rounded-[12px] px-4 py-2.5 text-sm transition-colors",
          on ? "bg-primary font-semibold text-white" : "text-white/65 hover:bg-white/8 hover:text-white",
          collapsed && "lg:justify-center lg:px-0",
        )}
      >
        {it.icon}
        <span className={cn("truncate", collapsed && "lg:sr-only")}>{it.label}</span>
        {count > 0 && (
          <span
            aria-label={t(d.admin.nav.newOrders, { count })}
            className={cn(
              "ml-auto grid h-5 min-w-5 animate-pulse place-items-center rounded-full bg-lime px-1.5 text-[11px] font-extrabold text-coal",
              collapsed && "lg:absolute lg:-top-1 lg:-right-1 lg:ml-0 lg:h-4 lg:min-w-4 lg:px-1 lg:text-[10px]",
            )}
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    );
  };
  return (
    <nav aria-label={d.admin.nav.open} className="flex flex-col gap-1">
      {items.map(link)}
      {superItems.length > 0 && (
        <>
          <span className={cn("mt-4 mb-1 ml-1.5 text-[11px] font-bold tracking-[0.4px] text-white/35", collapsed && "lg:hidden")}>{d.admin.nav.superadmin}</span>
          {collapsed && <hr className="mx-2 my-3 hidden border-white/15 lg:block" />}
          {superItems.map(link)}
        </>
      )}
    </nav>
  );
}

/** Активный пункт меню по адресу. usePathname — внутри Suspense, чтобы не мешать пререндеру. */
function ActiveNav(props: NavProps) {
  const pathname = usePathname();
  const path = pathname.replace(/^\/[a-z]{2}/, "") || "/";
  const all = [...props.items, ...props.superItems];
  // Самое длинное совпадение: /admin/menu важнее /admin
  const active = all
    .filter((it) => path === it.path || path.startsWith(`${it.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.path ?? null;
  return <Nav {...props} active={active} />;
}

/** Кнопка бургер-меню на узких экранах; пока меню закрыто, на ней виден счётчик новых заказов. */
function BurgerButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { d, t } = useI18n();
  const pending = usePendingCount();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls="admin-nav"
      aria-label={open ? d.common.close : d.admin.nav.open}
      className="relative grid size-10 place-items-center rounded-[12px] text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
    >
      {open ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
      {!open && pending > 0 && (
        <span
          aria-label={t(d.admin.nav.newOrders, { count: pending })}
          className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-[11px] font-extrabold text-coal"
        >
          {pending > 99 ? "99+" : pending}
        </span>
      )}
    </button>
  );
}

/** Каркас админки: тёмная боковая панель (на телефоне и планшете — полоса сверху с бургер-меню) и контент. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { d, href } = useI18n();
  const { data } = useSession();
  const user = data?.user;
  const n = d.admin.nav;
  const icon = "size-4 shrink-0";
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const sidebar = useSidebarWidth();
  const collapsed = sidebar.width === SIDEBAR.collapsed;

  // Открытое меню закрывается по Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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
        <aside
          style={{ "--sidebar-w": `${sidebar.width}px` } as CSSProperties}
          className={cn(
            "relative flex flex-col gap-3 bg-coal px-3 py-3 text-white winter:bg-[linear-gradient(180deg,#0d1650,#151b3a_40%,#222222)] winter:pt-7 lg:winter:pt-9 lg:sticky lg:top-0 lg:h-dvh lg:w-(--sidebar-w) lg:shrink-0 lg:gap-1 lg:py-6",
            collapsed ? "lg:px-3" : "lg:px-4",
          )}
        >
          <Garland className="absolute inset-x-0 top-0" />
          <ResizeHandle width={sidebar.width} label={n.resize} onDrag={sidebar.setDragging} onCommit={sidebar.commit} />
          <div className={cn("flex items-center justify-between gap-3 px-1.5 lg:mb-5", collapsed && "lg:justify-center lg:px-0")}>
            <Link href={href("/admin")} title={collapsed ? "drinkit admin" : undefined} className="flex min-w-0 items-center gap-2.5 text-lg font-extrabold">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary">
                <SnowflakeIcon className="hidden size-4 winter:block" aria-hidden />
              </span>
              <span className={cn("truncate", collapsed && "lg:sr-only")}>drinkit admin</span>
            </Link>
            <BurgerButton open={open} onToggle={() => setOpen((v) => !v)} />
          </div>

          {/* На узких экранах — выпадающее меню под полосой, на широких — всегда видно */}
          <div id="admin-nav" className={cn("flex-col gap-3 pb-2 lg:flex lg:flex-1 lg:gap-1 lg:pb-0", open ? "flex" : "hidden")}>
            <Suspense fallback={<Nav items={items} superItems={superItems} onNavigate={close} collapsed={collapsed} active={null} />}>
              <ActiveNav items={items} superItems={superItems} onNavigate={close} collapsed={collapsed} />
            </Suspense>

            <div className="flex flex-col gap-2 border-t border-white/10 pt-3 lg:mt-auto lg:border-0 lg:pt-0">
              <Link
                href={href("/")}
                onClick={close}
                title={collapsed ? n.toSite : undefined}
                className={cn("flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-sm text-white/65 hover:bg-white/8 hover:text-white", collapsed && "lg:justify-center lg:px-0")}
              >
                <ArrowLeftIcon className="size-4 shrink-0" /> <span className={cn("truncate", collapsed && "lg:sr-only")}>{n.toSite}</span>
              </Link>
              {user && (
                <div className={cn("flex items-center gap-2.5 rounded-[14px] bg-white/8 p-3", collapsed && "lg:flex-col lg:p-2")}>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#5E74F6] text-sm font-bold">
                    {(user.name ?? user.email ?? "?").slice(0, 1).toUpperCase()}
                  </span>
                  <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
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
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-end gap-2 px-4 pt-4 sm:px-8">
            <NotificationsMenu />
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
