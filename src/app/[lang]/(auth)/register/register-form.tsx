"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { AuthShell, Perks } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GoogleButton } from "@/components/auth/google-button";
import { useI18n } from "@/i18n/client";
import { apiError, http } from "@/lib/http";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";
import { fieldIssues } from "@/lib/validation/issues";

function strength(p: string) {
  return [p.length >= 8, /\d/.test(p), /[A-ZА-ЯЁƏĞİÖŞÜÇ]/.test(p), p.length >= 12 && /[^\w]/.test(p)].filter(Boolean).length;
}

export function RegisterScreen({ google }: { google: boolean }) {
  const { d, href, v } = useI18n();
  const r = d.auth.register;
  const router = useRouter();
  const [form, setForm] = useState<RegisterInput>({
    name: "", phone: "", email: "", password: "", passwordConfirm: "", acceptTerms: false as true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = <K extends keyof RegisterInput>(k: K, val: RegisterInput[K]) => setForm((f) => ({ ...f, [k]: val }));
  const s = strength(form.password);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(fieldIssues(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await http.post("/auth/register", form);
      await signIn("credentials", { email: parsed.data.email, password: form.password, remember: "true", redirect: false });
      router.replace(`${href("/verify-email")}?email=${encodeURIComponent(parsed.data.email)}&sent=1`);
    } catch (err) {
      const { message, fields } = apiError(err, d.errors.NETWORK);
      setErrors(fields);
      if (!Object.keys(fields).length) setFormError(message);
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={r.heroTitle}
      text={r.heroText}
      tag={r.tag}
      aside={<Perks items={r.perks} icons={["☕", "⏱", "↻"]} />}
      topLink={<>{r.haveAccount} <Link href={href("/login")} className="font-bold text-link">{d.common.login}</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
        <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">{r.title}</h2>
        <p className="-mt-1.5 text-[15px] text-muted-foreground">{r.subtitle}</p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Field className="min-w-0 flex-1" label={r.name} name="name" autoComplete="given-name" placeholder={r.namePlaceholder}
            value={form.name} error={v(errors.name)} onChange={(e) => set("name", e.target.value)} />
          <Field className="min-w-0 flex-1" label={<>{r.phone} <span className="font-normal text-faint">· {d.common.optional}</span></>}
            name="phone" type="tel" autoComplete="tel" placeholder="+7 ___ ___-__-__"
            value={form.phone} error={v(errors.phone)} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <Field label={d.auth.email} name="email" type="email" autoComplete="email" placeholder="user@drinkit.com"
          value={form.email} error={v(errors.email)} onChange={(e) => set("email", e.target.value)} />
        <Field label={d.auth.password} name="password" type="password" autoComplete="new-password" placeholder={r.passwordPlaceholder}
          value={form.password} error={v(errors.password)} onChange={(e) => set("password", e.target.value)}
          hint={
            <div className="flex flex-col gap-1">
              <div className="mt-0.5 flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={`block h-[5px] flex-1 rounded-sm ${i < s ? (s >= 3 ? "bg-success" : "bg-orange") : "bg-line"}`} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{form.password ? `${r.strength[s]} · ` : ""}{r.passwordHint}</p>
            </div>
          } />
        <Field label={d.auth.passwordConfirm} name="passwordConfirm" type="password" autoComplete="new-password" placeholder={d.auth.passwordConfirm}
          value={form.passwordConfirm} error={v(errors.passwordConfirm)} onChange={(e) => set("passwordConfirm", e.target.value)} />

        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-label">
          <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-primary" checked={form.acceptTerms === true}
            onChange={(e) => set("acceptTerms", e.target.checked as true)} />
          <span>{r.termsBefore} <span className="font-semibold text-link">{r.terms}</span> {r.termsAnd} <span className="font-semibold text-link">{r.privacy}</span></span>
        </label>
        {errors.acceptTerms && <p className="-mt-1 text-xs font-medium text-danger">{v(errors.acceptTerms)}</p>}

        {formError && <p role="alert" className="text-sm font-medium text-danger">{formError}</p>}
        <Button type="submit" loading={loading}>{r.submit}</Button>
        {google && <GoogleButton callbackUrl={() => href("/")} />}
        <p className="text-center text-sm text-muted-foreground">
          {r.haveAccount} <Link href={href("/login")} className="font-bold text-link">{d.common.login}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
