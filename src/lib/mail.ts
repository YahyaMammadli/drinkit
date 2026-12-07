import "server-only";
import nodemailer from "nodemailer";
import { format, type Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionaries";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
  return transporter;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type CodeMail = { to: string; name: string; code: string; purpose: "EMAIL_VERIFY" | "PASSWORD_RESET"; locale: Locale };

/** Письмо с кодом — по макету «15 Письмо с кодом (SMTP)», на языке пользователя. */
export async function sendCodeMail({ to, name, code, purpose, locale }: CodeMail) {
  const e = dictionaries[locale].email;
  const isVerify = purpose === "EMAIL_VERIFY";
  const title = isVerify ? e.verifyTitle : e.resetTitle;
  const lead = isVerify ? e.verifyLead : e.resetLead;
  const subject = format(isVerify ? e.verifySubject : e.resetSubject, { code });
  const greeting = format(e.greeting, { name: escapeHtml(name) });

  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;background:#F2F6FC;font-family:Arial,sans-serif;color:#444">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#334CDB;color:#fff;padding:24px 32px;font-size:20px;font-weight:800">drinkit</td></tr>
<tr><td style="padding:32px;font-size:15px;line-height:1.5">
<div style="font-size:24px;font-weight:800;color:#222;margin-bottom:16px">${title}</div>
<p style="margin:0 0 16px">${greeting} ${lead}</p>
<div style="display:inline-block;background:#E7F1FF;color:#182DA8;font-size:36px;font-weight:800;letter-spacing:10px;padding:14px 24px;border-radius:16px">${code}</div>
<p style="margin:16px 0">${e.validFor}</p>
<p style="margin:0;color:#9AA3B5;font-size:13px">${e.ignore}</p>
</td></tr>
<tr><td style="padding:16px 32px;border-top:1px solid #EEF1F6;font-size:12px;color:#9AA3B5">${e.auto}</td></tr>
</table></td></tr></table></body></html>`;

  const t = getTransporter();
  if (!t) {
    // В проде код в логи не пишем — кроме явно включённого MAIL_LOG_CODES на тестовом деплое
    if (process.env.NODE_ENV === "production" && process.env.MAIL_LOG_CODES !== "1") {
      throw new Error("SMTP не настроен: задайте SMTP_HOST в .env");
    }
    // Разработка без SMTP — код виден в консоли сервера
    console.info(`[mail] SMTP не настроен. ${to} → ${subject}`);
    return;
  }
  await t.sendMail({
    from: process.env.SMTP_FROM ?? "drinkit <no-reply@drinkit.local>",
    to,
    subject,
    text: `${title}

${lead}
${code}

${e.validFor}`,
    html,
  });
}
