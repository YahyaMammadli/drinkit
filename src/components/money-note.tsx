"use client";

import { useI18n } from "@/i18n/client";
import { useMoney } from "@/lib/currency/use-money";

/** Пояснение при показе цен не в рублях: сумма ориентировочная, платят в рублях. */
export function MoneyNote({ totalRub, className = "" }: { totalRub: number; className?: string }) {
  const { d, t } = useI18n();
  const { isBase, code, rub } = useMoney();
  if (isBase) return null;
  return (
    <p className={`rounded-[14px] bg-muted px-4 py-3 text-xs leading-relaxed text-muted-foreground ${className}`}>
      {t(d.money.approx, { currency: code, rub: rub(totalRub) })}
    </p>
  );
}
