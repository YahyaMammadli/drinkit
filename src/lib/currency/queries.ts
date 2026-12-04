import "server-only";
import { db } from "@/lib/db";
import type { CurrencyRate } from "./types";

export async function getCurrencies(onlyEnabled = true): Promise<CurrencyRate[]> {
  const rows = await db.currency.findMany({
    where: onlyEnabled ? { enabled: true } : undefined,
    orderBy: { sortOrder: "asc" },
  });
  return rows.map((c) => ({ ...c, rate: Number(c.rate), updatedAt: c.updatedAt.toISOString() }));
}
