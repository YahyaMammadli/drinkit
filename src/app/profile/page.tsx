import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { ProfileView } from "./profile-view";

export const metadata: Metadata = { title: "Профиль" };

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
