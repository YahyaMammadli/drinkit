"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { AuthShell, Steps } from "@/components/auth/auth-shell";
import { CodeInput } from "@/components/auth/code-input";
import { useCountdown } from "@/components/auth/use-countdown";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { AUTH } from "@/lib/auth/config";
import { apiError, http } from "@/lib/http";
import { emailSchema } from "@/lib/validation/auth";

export function VerifyEmail() {
  const { d, href } = useI18n();
  const vt = d.auth.verify;
  const params = useSearchParams();
  const router = useRouter();
  const { data: session, update, status } = useSession();
  const parsedEmail = emailSchema.safeParse(params.get("email") ?? session?.user.email);
  const email = parsedEmail.success ? parsedEmail.data : "";
  const alreadySent = params.get("sent") === "1";
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const timer = useCountdown(alreadySent ? AUTH.codeResendCooldownSec : 0);

  // Без email в адресе и без сессии подтверждать нечего
  useEffect(() => {
    if (status === "unauthenticated" && !parsedEmail.success) router.replace(href("/login"));
  }, [status, parsedEmail.success, router, href]);

  async function verify(e?: React.FormEvent) {
    e?.preventDefault();
    if (code.length !== AUTH.codeLength) return;
    setLoading(true);
    setMessage("");
    try {
      await http.post("/auth/verify-email", { email, code });
      setState("success");
      // Перевыпускаем токены: в них появится emailVerified = true
      if (status === "authenticated") await update();
    } catch (err) {
      const { message, code: errCode } = apiError(err, d.errors.NETWORK);
      setState("error");
      setMessage(message);
      if (errCode !== "CODE_WRONG") setCode("");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setMessage("");
    try {
      const { data } = await http.post<{ retryAfterSec: number }>("/auth/resend-code", { email });
      timer.start(data.retryAfterSec);
      setCode("");
      setState("idle");
    } catch (err) {
      const e = apiError(err, d.errors.NETWORK);
      if (typeof e.retryAfterSec === "number") timer.start(e.retryAfterSec);
      setMessage(e.message);
    }
  }

  if (state === "success") {
    return (
      <AuthShell title={vt.doneHeroTitle} text={vt.doneHeroText} tag={vt.doneTag} aside={<Steps current={3} />}>
        <div className="flex flex-col items-stretch gap-4 text-center">
          <div className="flex size-[88px] items-center justify-center self-center rounded-full bg-success text-[44px] font-extrabold text-white">✓</div>
          <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">{vt.doneTitle}</h2>
          <p className="text-[15px] leading-[1.45] text-muted-foreground"><b className="text-ink">{email}</b> {vt.doneText}</p>
          <CodeInput value={code} onChange={() => {}} state="success" disabled />
          <Link href={href("/")} className="rounded-full bg-primary py-[15px] font-bold text-white shadow-primary">{vt.toMenu}</Link>
          {status !== "authenticated" && <Link href={href("/login")} className="text-sm font-semibold text-link">{d.common.login}</Link>}
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={vt.heroTitle} text={vt.heroText} tag={vt.tag} aside={<Steps current={2} />}>
      <form onSubmit={verify} className="flex flex-col gap-4">
        <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">{vt.title}</h2>
        <p className="text-[15px] leading-[1.45] text-muted-foreground">{vt.sentTo} <b className="text-ink">{email}</b></p>
        <CodeInput value={code} onChange={(val) => { setCode(val); if (state === "error") setState("idle"); }} state={state} />
        {message && <p role="alert" className="text-[13px] font-medium text-danger">{message}</p>}
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          {timer.left > 0 ? (
            <>
              <span>{vt.resendIn} <b className="text-ink">{timer.label}</b></span>
              <span className="font-semibold text-faint">{vt.resend}</span>
            </>
          ) : (
            <>
              <span>{vt.noCode}</span>
              <button type="button" onClick={resend} className="font-semibold text-link">{vt.resend}</button>
            </>
          )}
        </div>
        <Button type="submit" loading={loading} disabled={code.length !== AUTH.codeLength}>{vt.submit}</Button>
        <p className="rounded-[14px] bg-mist px-4 py-3.5 text-[13px] leading-[1.45] text-label">{vt.note}</p>
      </form>
    </AuthShell>
  );
}
