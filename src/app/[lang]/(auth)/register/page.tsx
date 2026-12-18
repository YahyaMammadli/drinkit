import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { googleEnabled } from "@/lib/auth/oauth";
import { RegisterScreen } from "./register-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.register };
}

export default function RegisterPage() {
  return <RegisterScreen google={googleEnabled()} />;
}
