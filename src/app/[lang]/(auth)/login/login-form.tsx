"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { AuthShell, Perks } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useI18n } from "@/i18n/client";
import { loginSchema } from "@/lib/validation/auth";
import { fieldIssues } from "@/lib/validation/issues";

export function safeCallback(raw: string | null, fallback: string) {
  if (!raw?.startsWith("/")) return fallback;
  try {
    const url = new URL(raw, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : fallback;
  } catch {
    return fallback;
  }
}

export function LoginScreen({ google }: { google: boolean }) {
  const { d, href, v } = useI18n();
  const l = d.auth.login;
  const params = useSearchParams();
  const rawCallback = params.get("callbackUrl");
  const oauthError = params.get("error");
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState(oauthError ? (oauthError === "AccessDenied" ? l.oauthDenied : l.oauthFailed) : "");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(fieldIssues(parsed.error));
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
      setFormError(res?.error === "ACCOUNT_BLOCKED" ? l.blocked : l.invalid);
      return;
    }
    router.replace(safeCallback(rawCallback, href("/")));
    router.refresh();
  }

  return (
    <AuthShell
      title={l.heroTitle}
      text={l.heroText}
      tag={l.tag}
      aside={<Perks items={l.perks} />}
      topLink={<>{l.noAccount} <Link href={href("/register")} className="font-bold text-link">{l.registerLink}</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
        <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">{l.title}</h2>
        <p className="-mt-1.5 text-[15px] text-muted-foreground">{l.subtitle}</p>

        <Field label={d.auth.email} name="email" type="email" autoComplete="email" placeholder="user@drinkit.com"
          value={form.email} error={v(errors.email)} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field label={d.auth.password} name="password" type="password" autoComplete="current-password" placeholder="••••••••"
          value={form.password} error={v(errors.password)} onChange={(e) => setForm({ ...form, password: e.target.value })} />

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-label">
            <input type="checkbox" className="size-[18px] accent-primary" checked={form.remember}
              onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
            {l.remember}
          </label>
          <Link href={href("/forgot-password")} className="text-[13px] font-semibold text-link">{l.forgot}</Link>
        </div>

        {formError && <p role="alert" className="text-sm font-medium text-danger">{formError}</p>}
        <Button type="submit" loading={loading} className="mt-1.5">{l.submit}</Button>
        {google && <GoogleButton callbackUrl={() => safeCallback(rawCallback, href("/"))} />}
        <p className="mt-1 text-center text-sm text-muted-foreground">
          {l.noAccount} <Link href={href("/register")} className="font-bold text-link">{l.create}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
