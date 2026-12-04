"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { AuthShell, Steps } from "@/components/auth/auth-shell";
import { CodeInput } from "@/components/auth/code-input";
import { useCountdown } from "@/components/auth/use-countdown";
import { Button } from "@/components/ui/button";
import { apiError, http } from "@/lib/http";
import { AUTH } from "@/lib/auth/config";
import { emailSchema } from "@/lib/validation/auth";

export function VerifyEmail() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: session, update, status } = useSession();
  const parsedEmail = emailSchema.safeParse(params.get("email") ?? session?.user.email);
  const email = parsedEmail.success ? parsedEmail.data : "";
  const alreadySent = params.get("sent") === "1";

  // Без email в адресе и без сессии подтверждать нечего
  useEffect(() => {
    if (status === "unauthenticated" && !parsedEmail.success) router.replace("/login");
  }, [status, parsedEmail.success, router]);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const timer = useCountdown(alreadySent ? AUTH.codeResendCooldownSec : 0);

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
      const { message, code: errCode } = apiError(err);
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
      const e = apiError(err);
      if (typeof e.retryAfterSec === "number") timer.start(e.retryAfterSec);
      setMessage(e.message);
    }
  }

  if (state === "success") {
    return (
      <AuthShell title="Добро пожаловать!" text="Аккаунт активирован. Теперь можно делать заказы." tag="ГОТОВО" aside={<Steps current={3} />}>
        <div className="flex flex-col items-stretch gap-4 text-center">
          <div className="flex size-[88px] items-center justify-center self-center rounded-full bg-success text-[44px] font-extrabold text-white">✓</div>
          <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">Почта подтверждена</h2>
          <p className="text-[15px] leading-[1.45] text-muted"><b className="text-ink">{email}</b> успешно подтверждён. Теперь можно делать заказы.</p>
          <CodeInput value={code} onChange={() => {}} state="success" disabled />
          <Link href="/" className="rounded-full bg-primary py-[15px] font-bold text-white shadow-primary">Перейти в меню</Link>
          {status !== "authenticated" && <Link href="/login" className="text-sm font-semibold text-primary">Войти</Link>}
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Почти готово!"
      text="Мы отправили 6-значный код на вашу почту. Введите его, чтобы активировать аккаунт."
      tag="КОД В ПИСЬМЕ"
      aside={<Steps current={2} />}
    >
      <form onSubmit={verify} className="flex flex-col gap-4">
        <h2 className="text-[30px] font-extrabold tracking-[-0.5px]">Подтвердите почту</h2>
        <p className="text-[15px] leading-[1.45] text-muted">
          Введите код из письма, отправленного на <b className="text-ink">{email}</b>
        </p>
        <CodeInput value={code} onChange={(v) => { setCode(v); if (state === "error") setState("idle"); }} state={state} />
        {message && <p role="alert" className="text-[13px] font-medium text-danger">{message}</p>}
        <div className="flex items-center justify-between text-sm text-muted">
          {timer.left > 0 ? (
            <>
              <span>Отправить код повторно через <b className="text-ink">{timer.label}</b></span>
              <span className="font-semibold text-[#C5CCDD]">Отправить ещё раз</span>
            </>
          ) : (
            <>
              <span>Не пришёл код?</span>
              <button type="button" onClick={resend} className="font-semibold text-primary">Отправить ещё раз</button>
            </>
          )}
        </div>
        <Button type="submit" loading={loading} disabled={code.length !== AUTH.codeLength}>Подтвердить</Button>
        <p className="rounded-[14px] bg-mist px-4 py-3.5 text-[13px] leading-[1.45] text-[#555]">
          Не нашли письмо? Проверьте папку «Спам». Код действует 10 минут, после 5 неверных попыток нужно запросить новый.
        </p>
      </form>
    </AuthShell>
  );
}
