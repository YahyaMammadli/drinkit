import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, Perks } from "@/components/auth/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Регистрация" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Кофе, который ждёт тебя сам"
      text="Создайте аккаунт — сохраняйте любимые напитки и заказывайте без очереди."
      tag="БЕЗ ОЧЕРЕДИ"
      aside={<Perks items={[["☕", "Свои настройки напитков"], ["⏱", "Статус заказа онлайн"], ["↻", "Повтор заказа в один клик"]]} />}
      topLink={<>Уже есть аккаунт? <Link href="/login" className="font-bold text-primary">Войти</Link></>}
    >
      <RegisterForm />
    </AuthShell>
  );
}
