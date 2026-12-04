"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { BASE_CURRENCY, type CurrencyRate } from "@/lib/currency/types";
import { apiError, http } from "@/lib/http";

type Row = { code: string; symbol: string; rate: string; enabled: boolean; updatedAt: string };

export function CurrenciesEditor() {
  const { d, t, intl } = useI18n();
  const c = d.admin.currencies;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const dateFmt = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short" });

  const load = (list: CurrencyRate[]) =>
    setRows(list.map((r) => ({ code: r.code, symbol: r.symbol, rate: String(r.rate), enabled: r.enabled, updatedAt: r.updatedAt })));

  useEffect(() => {
    http.get<{ currencies: CurrencyRate[] }>("/admin/currencies")
      .then(({ data }) => load(data.currencies))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
  }, [d.errors.NETWORK]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!rows) return;
    setSaving(true);
    setErrors({});
    try {
      const { data } = await http.put<{ currencies: CurrencyRate[] }>("/admin/currencies", {
        currencies: rows.map((r) => ({ code: r.code, rate: Number(r.rate.replace(",", ".")), enabled: r.enabled })),
      });
      load(data.currencies);
      toast.success(c.saved);
    } catch (err) {
      const e2 = apiError(err, d.errors.NETWORK);
      setErrors(e2.fields);
      toast.error(e2.message);
    } finally {
      setSaving(false);
    }
  }

  if (!rows) return <div className="mt-6 h-64 animate-pulse rounded-[24px] bg-card" />;

  return (
    <form onSubmit={save} className="mt-6 flex flex-col gap-4 rounded-[24px] bg-card p-6">
      <div className="grid grid-cols-[1fr_140px_80px] gap-3 text-xs font-bold text-muted-foreground uppercase">
        <span>{c.code}</span><span>{c.rate}</span><span className="text-center">{c.enabled}</span>
      </div>
      {rows.map((r, i) => {
        const base = r.code === BASE_CURRENCY;
        const err = errors[`currencies.${i}.rate`];
        return (
          <div key={r.code} className="grid grid-cols-[1fr_140px_80px] items-center gap-3">
            <div>
              <p className="font-bold">{r.symbol} {r.code} {base && <span className="text-xs font-normal text-muted-foreground">· {c.base}</span>}</p>
              <p className="text-xs text-faint">{t(c.updated, { date: dateFmt.format(new Date(r.updatedAt)) })}</p>
            </div>
            <div>
              <input
                inputMode="decimal"
                aria-label={`${c.rate} ${r.code}`}
                aria-invalid={Boolean(err)}
                disabled={base}
                value={r.rate}
                onChange={(e) => setRows(rows.map((x) => (x.code === r.code ? { ...x, rate: e.target.value } : x)))}
                className="h-11 w-full rounded-[12px] border-[1.5px] border-transparent bg-muted px-3 text-right font-semibold outline-none focus:border-primary disabled:opacity-60 aria-invalid:border-danger"
              />
              {err && <p className="mt-1 text-xs text-danger">{err}</p>}
            </div>
            <input
              type="checkbox"
              aria-label={`${c.enabled} ${r.code}`}
              disabled={base}
              checked={r.enabled}
              onChange={(e) => setRows(rows.map((x) => (x.code === r.code ? { ...x, enabled: e.target.checked } : x)))}
              className="size-5 justify-self-center accent-primary"
            />
          </div>
        );
      })}
      <Button type="submit" loading={saving} className="mt-2 self-end">{c.save}</Button>
    </form>
  );
}
