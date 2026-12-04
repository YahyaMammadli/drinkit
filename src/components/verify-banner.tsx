"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useI18n } from "@/i18n/client";

export function VerifyBanner() {
  const { d, href } = useI18n();
  const { data } = useSession();
  if (!data?.user || data.user.emailVerified) return null;
  return (
    <div className="bg-lime px-6 py-3 text-center text-sm font-semibold text-coal">
      {d.home.verifyBanner}{" "}
      <Link href={href("/verify-email")} className="underline">{d.home.verifyBannerLink}</Link>
    </div>
  );
}
