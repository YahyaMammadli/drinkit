import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { HistoryView } from "./history-view";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).d.meta.adminHistory };
}

export default function Page() {
  return <HistoryView />;
}
