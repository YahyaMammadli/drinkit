"use client";

import { TextField } from "@/components/admin/ui";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/client";
import { LOCALE_LABEL } from "@/i18n/config";

export const TRANSLATED_LOCALES = ["en", "az"] as const;
export type TranslatedLocale = (typeof TRANSLATED_LOCALES)[number];

export type TranslationField = {
  label: string;
  maxLength: number;
  multiline?: boolean;
  values: Record<TranslatedLocale, string>;
  onChange: (locale: TranslatedLocale, value: string) => void;
  errors?: Partial<Record<TranslatedLocale, string>>;
};

/** Переводы названия (и описания) на английский и азербайджанский. Русский вводится в основных полях формы. */
export function TranslationFields({ fields }: { fields: TranslationField[] }) {
  const { d, t } = useI18n();
  const c = d.admin.common;
  return (
    <section className="flex flex-col gap-3 rounded-[16px] bg-muted/60 p-4">
      <div>
        <h3 className="text-sm font-bold">{c.translations}</h3>
        <p className="text-xs text-muted-foreground">{c.translationsHint}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {TRANSLATED_LOCALES.map((locale) => (
          <div key={locale} className="flex flex-col gap-3">
            {fields.map((f) => {
              const label = t(c.inLang, { field: f.label, lang: LOCALE_LABEL[locale] });
              return f.multiline ? (
                <label key={f.label} className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{label}</span>
                  <Textarea value={f.values[locale]} onChange={(e) => f.onChange(locale, e.target.value)} maxLength={f.maxLength} rows={2}
                    aria-invalid={Boolean(f.errors?.[locale])} className="rounded-[12px] border-0 bg-card" />
                </label>
              ) : (
                <TextField key={f.label} label={label} value={f.values[locale]} onChange={(e) => f.onChange(locale, e.target.value)}
                  error={f.errors?.[locale]} maxLength={f.maxLength} />
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
