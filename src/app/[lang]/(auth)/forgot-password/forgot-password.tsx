"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { CodeInput } from "@/components/auth/code-input";
import { useCountdown } from "@/components/auth/use-countdown";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useI18n } from "@/i18n/client";
import { apiError, http } from "@/lib/http";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/auth";
import { fieldIssues } from "@/lib/validation/issues";

type Step = "email" | "reset" | "done";

export function ForgotPassword() {
  const { d, t, href, v } = useI18n();
  const f = d.auth.forgot;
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
      const e = apiError(err, d.errors.NETWORK);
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
      return setErrors(fieldIssues(parsed.error));
    }
    setErrors({});
    setMessage("");
    setLoading(true);
    try {
      await http.post("/auth/password/reset", parsed.data);
      setStep("done");
    } catch (err) {
      const e = apiError(err, d.errors.NETWORK);
      setErrors(e.fields);
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={f.heroTitle}
      text={f.heroText}
      topLink={<>{f.remembered} <Link href={href("/login")} className="font-bold text-link">{d.common.login}</Link></>}
    >
      <Link href={href("/login")} className="text-sm font-semibold text-link">{f.back}</Link>
      <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">{f.title}</h2>

      {step === "email" && (
        <form onSubmit={requestCode} noValidate className="flex flex-col gap-3.5">
          <p className="-mt-1.5 text-[15px] text-muted-foreground">{f.subtitle}</p>
          <Field label={d.auth.email} name="email" type="email" autoComplete="email" placeholder="user@drinkit.com"
            value={form.email} error={v(errors.email)} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {message && <p role="alert" className="text-sm font-medium text-danger">{message}</p>}
          <Button type="submit" loading={loading} className="mt-1.5">{f.send}</Button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={reset} noValidate className="flex flex-col gap-3.5">
          <p className="rounded-[14px] bg-lime-soft px-4 py-3.5 text-[13px] leading-[1.4] font-medium text-lime-ink">
            {t(f.sent, { email: form.email })}
          </p>
          <CodeInput value={form.code} onChange={(code) => setForm({ ...form, code })} state={errors.code ? "error" : "idle"} />
          {errors.code && <p className="-mt-2 text-xs font-medium text-danger">{v(errors.code)}</p>}
          <Field label={f.newPassword} name="password" type="password" autoComplete="new-password"
            value={form.password} error={v(errors.password)} onChange={(e) => setForm({ ...form, password: e.target.value })}
            hint={<p className="text-xs text-muted-foreground">{d.auth.register.passwordHint}</p>} />
          <Field label={d.auth.passwordConfirm} name="passwordConfirm" type="password" autoComplete="new-password"
            value={form.passwordConfirm} error={v(errors.passwordConfirm)} onChange={(e) => setForm({ ...form, passwordConfirm: e.target.value })} />
          {message && <p role="alert" className="text-sm font-medium text-danger">{message}</p>}
          <Button type="submit" loading={loading}>{f.save}</Button>
          <p className="text-center text-sm text-muted-foreground">
            {f.noEmail}{" "}
            {timer.left > 0 ? (
              <span>{d.auth.verify.resend} · {timer.label}</span>
            ) : (
              <button type="button" onClick={() => requestCode()} className="font-bold text-link">{d.auth.verify.resend}</button>
            )}
          </p>
        </form>
      )}

      {step === "done" && (
        <div className="flex flex-col gap-4">
          <p className="rounded-[14px] bg-lime-soft px-4 py-3.5 text-sm font-medium text-lime-ink">{f.done}</p>
          <Link href={href("/login")} className="rounded-full bg-primary py-[15px] text-center font-bold text-white shadow-primary">{d.common.login}</Link>
        </div>
      )}
    </AuthShell>
  );
}
