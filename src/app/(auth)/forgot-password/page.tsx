import type { Metadata } from "next";
import { ForgotPassword } from "./forgot-password";

export const metadata: Metadata = { title: "Восстановление пароля" };

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
