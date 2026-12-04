"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { CodeInput } from "@/components/auth/code-input";
import { useCountdown } from "@/components/auth/use-countdown";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { apiError, http } from "@/lib/http";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/auth";

type Step = "email" | "reset" | "done";

export function ForgotPassword() {
  const [step, setStep] = useState<Step>("email");
  const [form, setForm] = useState({ email: "", code: "", password: "", passwordConfirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const timer = useCountdown();

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    const parsed = forgotPasswordSchema.safeParse(form);
    if (!parsed.success) return setErrors({ email: parsed.error.issues[0].message });
    setErrors({});
    setMessage("");
    setLoading(true);
    try {
      const { data } = await http.post<{ retryAfterSec: number }>("/auth/password/forgot", parsed.data);
      timer.start(data.retryAfterSec);
      setStep("reset");
    } catch (err) {
      const e = apiError(err);
      if (typeof e.retryAfterSec === "number") {
        timer.start(e.retryAfterSec);
        setStep("reset");
      }
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    const parsed = resetPasswordSchema.safeParse(form);
    if (!parsed.success) {
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
    }
    setErrors({});
    setMessage("");
    setLoading(true);
    try {
      await http.post("/auth/password/reset", parsed.data);
      setStep("done");
    } catch (err) {
      const e = apiError(err);
      setErrors(e.fields);
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Бывает со всеми"
      text="Отправим код для сброса пароля — и вы снова в деле."
      topLink={<>Вспомнили? <Link href="/login" className="font-bold text-primary">Войти</Link></>}
    >
      <Link href="/login" className="text-sm font-semibold text-primary">← Назад ко входу</Link>
      <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">Восстановление пароля</h2>

      {step === "email" && (
        <form onSubmit={requestCode} noValidate className="flex flex-col gap-3.5">
          <p className="-mt-1.5 text-[15px] text-muted">Укажите email, который использовали при регистрации</p>
          <Field label="Email" name="email" type="email" autoComplete="email" placeholder="anna@mail.ru"
            value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {message && <p role="alert" className="text-sm font-medium text-danger">{message}</p>}
          <Button type="submit" loading={loading} className="mt-1.5">Отправить код</Button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={reset} noValidate className="flex flex-col gap-3.5">
          <p className="rounded-[14px] bg-[#EAF8C4] px-4 py-3.5 text-[13px] leading-[1.4] font-medium text-[#2F5A0E]">
            ✓ Если аккаунт с адресом {form.email} существует, мы отправили на него код. Код действует 10 минут.
          </p>
          <CodeInput value={form.code} onChange={(code) => setForm({ ...form, code })} state={errors.code ? "error" : "idle"} />
          {errors.code && <p className="-mt-2 text-xs font-medium text-danger">{errors.code}</p>}
          <Field label="Новый пароль" name="password" type="password" autoComplete="new-password"
            value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            hint={<p className="text-xs text-muted">Минимум 8 символов, цифра и заглавная буква</p>} />
          <Field label="Повторите пароль" name="passwordConfirm" type="password" autoComplete="new-password"
            value={form.passwordConfirm} error={errors.passwordConfirm} onChange={(e) => setForm({ ...form, passwordConfirm: e.target.value })} />
          {message && <p role="alert" className="text-sm font-medium text-danger">{message}</p>}
          <Button type="submit" loading={loading}>Сохранить пароль</Button>
          <p className="text-center text-sm text-muted">
            Не пришло письмо?{" "}
            {timer.left > 0 ? (
              <span>Отправить ещё раз · {timer.label}</span>
            ) : (
              <button type="button" onClick={() => requestCode()} className="font-bold text-primary">Отправить ещё раз</button>
            )}
          </p>
        </form>
      )}

      {step === "done" && (
        <div className="flex flex-col gap-4">
          <p className="rounded-[14px] bg-[#EAF8C4] px-4 py-3.5 text-sm font-medium text-[#2F5A0E]">
            ✓ Пароль обновлён. Все прежние сессии завершены — войдите с новым паролем.
          </p>
          <Link href="/login" className="rounded-full bg-primary py-[15px] text-center font-bold text-white shadow-primary">Войти</Link>
        </div>
      )}
    </AuthShell>
  );
}
