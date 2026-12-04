import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, Perks } from "@/components/auth/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Вход" };

export default function LoginPage() {
  return (
    <AuthShell
      title="С возвращением!"
      text="Войдите, и ваш любимый напиток будет ждать вас без очереди."
      tag="БЕЗ ОЧЕРЕДИ"
      aside={<Perks items={[["⚡", "Заказ за пару кликов"], ["↻", "Повтор прошлых заказов"], ["★", "История заказов в профиле"]]} />}
      topLink={<>Нет аккаунта? <Link href="/register" className="font-bold text-primary">Зарегистрироваться</Link></>}
    >
      {/* useSearchParams (callbackUrl) читается только на клиенте */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
