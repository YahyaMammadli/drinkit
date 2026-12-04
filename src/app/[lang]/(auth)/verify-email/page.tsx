import type { Metadata } from "next";
import { Suspense } from "react";
import { getI18n } from "@/i18n/server";
import { VerifyEmail } from "./verify-email";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.verify };
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
