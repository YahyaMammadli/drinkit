import "server-only";
import nodemailer from "nodemailer";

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

type CodeMail = { to: string; name: string; code: string; purpose: "EMAIL_VERIFY" | "PASSWORD_RESET" };

/** Письмо с кодом — по макету «15 Письмо с кодом (SMTP)». */
export async function sendCodeMail({ to, name, code, purpose }: CodeMail) {
  const isVerify = purpose === "EMAIL_VERIFY";
  const title = isVerify ? "Подтвердите почту" : "Сброс пароля";
  const lead = isVerify
    ? "Чтобы завершить регистрацию, введите этот код на сайте:"
    : "Чтобы задать новый пароль, введите этот код на сайте:";
  const subject = isVerify ? `Ваш код подтверждения: ${code}` : `Код для сброса пароля: ${code}`;

  const html = `<!doctype html><html lang="ru"><body style="margin:0;background:#F2F6FC;font-family:Arial,sans-serif;color:#444">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#334CDB;color:#fff;padding:24px 32px;font-size:20px;font-weight:800">drinkit</td></tr>
<tr><td style="padding:32px;font-size:15px;line-height:1.5">
<div style="font-size:24px;font-weight:800;color:#222;margin-bottom:16px">${title}</div>
<p style="margin:0 0 16px">Здравствуйте, ${escapeHtml(name)}! ${lead}</p>
<div style="display:inline-block;background:#E7F1FF;color:#182DA8;font-size:36px;font-weight:800;letter-spacing:10px;padding:14px 24px;border-radius:16px">${code}</div>
<p style="margin:16px 0">Код действует <b>10 минут</b>. Никому его не сообщайте — сотрудники кофейни никогда его не спросят.</p>
<p style="margin:0;color:#9AA3B5;font-size:13px">Если вы не запрашивали код, просто проигнорируйте это письмо.</p>
</td></tr>
<tr><td style="padding:16px 32px;border-top:1px solid #EEF1F6;font-size:12px;color:#9AA3B5">Письмо отправлено автоматически, отвечать на него не нужно.</td></tr>
</table></td></tr></table></body></html>`;

  const t = getTransporter();
  if (!t) {
    if (process.env.NODE_ENV === "production") {
      // В проде код в логи не пишем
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
    text: `${title}\n\n${lead}\n${code}\n\nКод действует 10 минут.`,
    html,
  });
}
