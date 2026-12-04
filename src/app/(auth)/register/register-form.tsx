"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { apiError, http } from "@/lib/http";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";

function strength(p: string) {
  return [p.length >= 8, /\d/.test(p), /[A-ZА-ЯЁ]/.test(p), p.length >= 12 && /[^\w]/.test(p)].filter(Boolean).length;
}
const strengthLabel = ["Слабый пароль", "Слабый пароль", "Средний пароль", "Хороший пароль", "Надёжный пароль"];

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState<RegisterInput>({
    name: "", phone: "", email: "", password: "", passwordConfirm: "", acceptTerms: false as true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = <K extends keyof RegisterInput>(k: K, v: RegisterInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const s = strength(form.password);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await http.post("/auth/register", form);
      // Сразу входим, чтобы после подтверждения почты не вводить пароль ещё раз
      await signIn("credentials", { email: parsed.data.email, password: form.password, remember: "true", redirect: false });
      router.replace(`/verify-email?email=${encodeURIComponent(parsed.data.email)}&sent=1`);
    } catch (err) {
      const { message, fields } = apiError(err);
      setErrors(fields);
      if (!Object.keys(fields).length) setFormError(message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">Регистрация</h2>
      <p className="-mt-1.5 text-[15px] text-muted">Это займёт меньше минуты</p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Field className="flex-1" label="Имя" name="name" autoComplete="given-name" placeholder="Анна"
          value={form.name} error={errors.name} onChange={(e) => set("name", e.target.value)} />
        <Field className="flex-1" label={<>Телефон <span className="font-normal text-faint">· по желанию</span></>}
          name="phone" type="tel" autoComplete="tel" placeholder="+7 ___ ___-__-__"
          value={form.phone} error={errors.phone} onChange={(e) => set("phone", e.target.value)} />
      </div>
      <Field label="Email" name="email" type="email" autoComplete="email" placeholder="anna@mail.ru"
        value={form.email} error={errors.email} onChange={(e) => set("email", e.target.value)} />
      <Field label="Пароль" name="password" type="password" autoComplete="new-password" placeholder="Минимум 8 символов"
        value={form.password} error={errors.password} onChange={(e) => set("password", e.target.value)}
        hint={
          <div className="flex flex-col gap-1">
            <div className="mt-0.5 flex gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <i key={i} className={`block h-[5px] flex-1 rounded-sm ${i < s ? (s >= 3 ? "bg-success" : "bg-orange") : "bg-line"}`} />
              ))}
            </div>
            <p className="text-xs text-muted">
              {form.password ? `${strengthLabel[s]} · ` : ""}минимум 8 символов, цифра и заглавная буква
            </p>
          </div>
        } />
      <Field label="Повторите пароль" name="passwordConfirm" type="password" autoComplete="new-password" placeholder="Повторите пароль"
        value={form.passwordConfirm} error={errors.passwordConfirm} onChange={(e) => set("passwordConfirm", e.target.value)} />

      <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-[#444]">
        <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-primary" checked={form.acceptTerms === true}
          onChange={(e) => set("acceptTerms", e.target.checked as true)} />
        <span>Я принимаю <span className="font-semibold text-primary">условия</span> и <span className="font-semibold text-primary">политику конфиденциальности</span></span>
      </label>
      {errors.acceptTerms && <p className="-mt-1 text-xs font-medium text-danger">{errors.acceptTerms}</p>}

      {formError && <p role="alert" className="text-sm font-medium text-danger">{formError}</p>}
      <Button type="submit" loading={loading}>Создать аккаунт</Button>
      <p className="text-center text-sm text-muted">
        Уже есть аккаунт? <Link href="/login" className="font-bold text-primary">Войти</Link>
      </p>
    </form>
  );
}
