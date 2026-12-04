"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

export function VerifyBanner() {
  const { data } = useSession();
  if (!data?.user || data.user.emailVerified) return null;
  return (
    <div className="bg-lime px-6 py-3 text-center text-sm font-semibold">
      Подтвердите почту, чтобы делать заказы.{" "}
      <Link href="/verify-email" className="underline">Ввести код</Link>
    </div>
  );
}
