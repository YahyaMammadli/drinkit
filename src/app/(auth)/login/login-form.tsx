"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { loginSchema } from "@/lib/validation/auth";

/** Только относительные пути — защита от open redirect. */
function safeCallback(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

export function LoginForm() {
  const callbackUrl = safeCallback(useSearchParams().get("callbackUrl"));
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setLoading(true);
    const res = await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      remember: String(parsed.data.remember),
      redirect: false,
    });
    setLoading(false);
    if (!res?.ok) {
      setFormError("Неверный email или пароль");
      return;
    }
    router.replace(callbackUrl);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
      <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">Вход</h2>
      <p className="-mt-1.5 text-[15px] text-muted">Рады видеть вас снова</p>

      <Field label="Email" name="email" type="email" autoComplete="email" placeholder="anna@mail.ru"
        value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <Field label="Пароль" name="password" type="password" autoComplete="current-password" placeholder="••••••••"
        value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />

      <div className="flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#444]">
          <input type="checkbox" className="size-[18px] accent-primary" checked={form.remember}
            onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
          Запомнить меня
        </label>
        <Link href="/forgot-password" className="text-[13px] font-semibold text-primary">Забыли пароль?</Link>
      </div>

      {formError && <p role="alert" className="text-sm font-medium text-danger">{formError}</p>}
      <Button type="submit" loading={loading} className="mt-1.5">Войти</Button>
      <p className="mt-1 text-center text-sm text-muted">
        Нет аккаунта? <Link href="/register" className="font-bold text-primary">Создать</Link>
      </p>
    </form>
  );
}
