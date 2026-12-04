import { AdminShell } from "@/components/admin/shell";

/** Доступ к /admin/* проверяет proxy.ts (роль), данные — API с проверкой роли. */
export default function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
