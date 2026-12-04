import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { ForgotPassword } from "./forgot-password";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.forgot };
}

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
