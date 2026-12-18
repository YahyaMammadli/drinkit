import type { Metadata } from "next";
import { Suspense } from "react";
import { getI18n } from "@/i18n/server";
import { googleEnabled } from "@/lib/auth/oauth";
import { LoginScreen } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.login };
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginScreen google={googleEnabled()} />
    </Suspense>
  );
}
