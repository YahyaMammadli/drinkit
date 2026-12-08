import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getI18n } from "@/i18n/server";
import { NO_INDEX } from "@/lib/seo";
import { ProfileView } from "./profile-view";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.profile, robots: NO_INDEX };
}

export default function ProfilePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6">
        <ProfileView />
      </main>
    </>
  );
}
