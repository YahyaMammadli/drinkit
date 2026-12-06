import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { AnalyticsView } from "./analytics-view";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminAnalytics };
}

export default function Page() {
  return <AnalyticsView />;
}
