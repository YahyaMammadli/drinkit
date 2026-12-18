"use client";

import { ImagePlusIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { TRANSLATED_LOCALES, TranslationFields, type TranslatedLocale } from "@/components/admin/translation-fields";
import { SelectField, TextField, Toggle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/client";
import { LOCALE_LABEL } from "@/i18n/config";
import type { AdminCategory, AdminProduct } from "@/lib/admin/menu";
import { apiError, http } from "@/lib/http";
import { MENU_KINDS, type MenuKind } from "@/lib/menu/kinds";
import { localName } from "@/lib/menu/localize";

type SizeDraft = { key: string; id?: string; label: string; price: string };
type Names = { name: string; nameEn: string; nameAz: string };
type OptionDraft = Names & { key: string; id?: string; priceDelta: string };
type GroupDraft = Names & { key: string; id?: string; required: boolean; multiple: boolean; options: OptionDraft[] };
type Draft = {
  categoryId: string;
  name: string;
  nameEn: string;
  nameAz: string;
  description: string;
  descriptionEn: string;
  descriptionAz: string;
  imageUrl: string | null;
  badge: "HIT" | null;
  menu: MenuKind | "";
  isAvailable: boolean;
  sizes: SizeDraft[];
  optionGroups: GroupDraft[];
};

let seq = 0;
const newKey = () => `k${++seq}`;
const NO_BADGE = "none";

function toDraft(p: AdminProduct | null, categoryId: string, menu: MenuKind | ""): Draft {
  if (!p) {
    return {
      categoryId,
      name: "",
      nameEn: "",
      nameAz: "",
      description: "",
      descriptionEn: "",
      descriptionAz: "",
      imageUrl: null,
      badge: null,
      menu,
      isAvailable: true,
      sizes: [{ key: newKey(), label: "", price: "" }],
      optionGroups: [],
    };
  }
  return {
    categoryId: p.categoryId,
    name: p.name,
    nameEn: p.nameEn,
    nameAz: p.nameAz,
    description: p.description,
    descriptionEn: p.descriptionEn,
    descriptionAz: p.descriptionAz,
    imageUrl: p.imageUrl,
    badge: p.badge,
    menu: p.menu,
    isAvailable: p.isAvailable,
    sizes: p.sizes.map((s) => ({ key: newKey(), id: s.id, label: s.label, price: String(s.price) })),
    optionGroups: p.optionGroups.map((g) => ({
      key: newKey(),
      id: g.id,
      name: g.name,
      nameEn: g.nameEn,
      nameAz: g.nameAz,
      required: g.required,
      multiple: g.multiple,
      options: g.options.map((o) => ({ key: newKey(), id: o.id, name: o.name, nameEn: o.nameEn, nameAz: o.nameAz, priceDelta: String(o.priceDelta) })),
    })),
  };
}

const toInt = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(/\s/g, "")));

export function ProductForm({
  product,
  categories,
  defaultCategoryId,
  defaultMenu,
  onClose,
  onSaved,
}: {
  product: AdminProduct | null;
  categories: AdminCategory[];
  defaultCategoryId?: string;
  defaultMenu?: MenuKind;
  onClose: () => void;
  onSaved: (p: AdminProduct, created: boolean) => void;
}) {
  const { d, v, t, locale, intl } = useI18n();
  const f = d.admin.menu.form;
  const newHint = !product
    ? t(f.newAuto, { badge: d.menu.badgeNew })
    : product.newUntil
      ? t(f.newUntil, { badge: d.menu.badgeNew, date: new Intl.DateTimeFormat(intl, { dateStyle: "medium" }).format(new Date(product.newUntil)) })
      : null;
  const [draft, setDraft] = useState(() => toDraft(product, defaultCategoryId ?? "", defaultMenu ?? ""));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, value: Draft[K]) => setDraft((x) => ({ ...x, [k]: value }));
  const err = (path: string) => errors[path];
  const setSize = (i: number, patch: Partial<SizeDraft>) =>
    set("sizes", draft.sizes.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const setGroup = (i: number, patch: Partial<GroupDraft>) =>
    set("optionGroups", draft.optionGroups.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const setOption = (gi: number, oi: number, patch: Partial<OptionDraft>) =>
    setGroup(gi, { options: draft.optionGroups[gi].options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) });

  async function upload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await http.post<{ url: string }>("/admin/uploads", form, { headers: { "Content-Type": "multipart/form-data" } });
      set("imageUrl", data.url);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      categoryId: draft.categoryId,
      name: draft.name,
      nameEn: draft.nameEn,
      nameAz: draft.nameAz,
      description: draft.description,
      descriptionEn: draft.descriptionEn,
      descriptionAz: draft.descriptionAz,
      imageUrl: draft.imageUrl,
      badge: draft.badge,
      menu: draft.menu || undefined,
      isAvailable: draft.isAvailable,
      sizes: draft.sizes.map((s) => ({ id: s.id, label: s.label, price: toInt(s.price) })),
      optionGroups: draft.optionGroups.map((g) => ({
        id: g.id,
        name: g.name,
        nameEn: g.nameEn,
        nameAz: g.nameAz,
        required: g.required,
        multiple: g.multiple,
        options: g.options.map((o) => ({ id: o.id, name: o.name, nameEn: o.nameEn, nameAz: o.nameAz, priceDelta: toInt(o.priceDelta || "0") })),
      })),
    };
    try {
      const { data } = product
        ? await http.put<{ product: AdminProduct }>(`/admin/products/${product.id}`, body)
        : await http.post<{ product: AdminProduct }>("/admin/products", body);
      toast.success(product ? f.updated : f.created);
      onSaved(data.product, !product);
    } catch (e2) {
      const ae = apiError(e2, d.errors.NETWORK);
      setErrors(ae.fields);
      toast.error(ae.message);
    } finally {
      setSaving(false);
    }
  }

  const section = "flex flex-col gap-3 rounded-[16px] bg-muted/60 p-4";
  const h3 = "text-sm font-bold";

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-hidden rounded-[24px] p-0 sm:max-w-3xl">
        <form onSubmit={submit} className="flex max-h-[92dvh] flex-col">
          <div className="border-b border-border px-6 pt-6 pb-4">
            <DialogTitle className="text-xl font-extrabold">{product ? f.editTitle : f.newTitle}</DialogTitle>
            <DialogDescription className="sr-only">{d.admin.menu.subtitle}</DialogDescription>
          </div>

          <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
            <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{f.photo}</span>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="relative grid aspect-square place-items-center overflow-hidden rounded-[16px] border-2 border-dashed border-border bg-muted text-muted-foreground hover:border-primary"
                >
                  {draft.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.imageUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-1 px-2 text-center text-xs">
                      <ImagePlusIcon className="size-6" />
                      {uploading ? d.common.wait : f.upload}
                    </span>
                  )}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label={f.upload}
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
                />
                {draft.imageUrl ? (
                  <Button type="button" variant="ghost" size="sm" onClick={() => set("imageUrl", null)}>
                    <XIcon /> {f.removePhoto}
                  </Button>
                ) : (
                  <span className="text-[11px] text-faint">{f.photoHint}</span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <TextField label={f.name} value={draft.name} onChange={(e) => set("name", e.target.value)} error={err("name")} maxLength={80} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <SelectField
                    label={f.category}
                    value={draft.categoryId}
                    onChange={(val) => set("categoryId", val)}
                    placeholder={v("categoryRequired")}
                    error={err("categoryId")}
                    options={categories.map((c) => ({ value: c.id, label: localName(c, locale) }))}
                  />
                  <SelectField
                    label={f.menu}
                    value={draft.menu}
                    onChange={(val) => set("menu", val as MenuKind)}
                    placeholder={v("menuRequired")}
                    error={err("menu")}
                    options={MENU_KINDS.map((k) => ({ value: k, label: d.menu.kinds[k] }))}
                  />
                  <SelectField
                    label={f.badge}
                    value={draft.badge ?? NO_BADGE}
                    onChange={(val) => set("badge", val === NO_BADGE ? null : "HIT")}
                    options={[
                      { value: NO_BADGE, label: f.noBadge },
                      { value: "HIT", label: d.menu.badgeHit },
                    ]}
                  />
                </div>
                {newHint && <p className="-mt-1 text-xs text-muted-foreground">{newHint}</p>}
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{f.description}</span>
                  <Textarea
                    value={draft.description}
                    onChange={(e) => set("description", e.target.value)}
                    maxLength={300}
                    rows={2}
                    aria-invalid={Boolean(err("description"))}
                    className="rounded-[12px] border-0 bg-muted"
                  />
                </label>
                <label className="flex items-center gap-3 text-sm font-semibold">
                  <Toggle checked={draft.isAvailable} onCheckedChange={(val) => set("isAvailable", val)} />
                  {f.available}
                </label>
              </div>
            </div>

            <TranslationFields
              fields={[
                {
                  label: f.name,
                  maxLength: 80,
                  values: { en: draft.nameEn, az: draft.nameAz },
                  onChange: (lang: TranslatedLocale, value) => set(lang === "en" ? "nameEn" : "nameAz", value),
                  errors: { en: err("nameEn"), az: err("nameAz") },
                },
                {
                  label: f.description,
                  maxLength: 300,
                  multiline: true,
                  values: { en: draft.descriptionEn, az: draft.descriptionAz },
                  onChange: (lang: TranslatedLocale, value) => set(lang === "en" ? "descriptionEn" : "descriptionAz", value),
                },
              ]}
            />

            <section className={section}>
              <h3 className={h3}>{f.sizes}</h3>
              {err("sizes") && <p className="text-xs font-medium text-danger">{err("sizes")}</p>}
              {draft.sizes.map((s, i) => (
                <div key={s.key} className="grid grid-cols-[1fr_120px_auto] items-start gap-2">
                  <TextField
                    aria-label={f.sizeLabel}
                    placeholder={f.sizePlaceholder}
                    value={s.label}
                    onChange={(e) => setSize(i, { label: e.target.value })}
                    error={err(`sizes.${i}.label`)}
                  />
                  <TextField
                    aria-label={f.price}
                    placeholder={f.price}
                    inputMode="numeric"
                    value={s.price}
                    onChange={(e) => setSize(i, { price: e.target.value.replace(/[^\d]/g, "") })}
                    error={err(`sizes.${i}.price`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="mt-1.5 text-danger"
                    aria-label={f.remove}
                    disabled={draft.sizes.length === 1}
                    onClick={() => set("sizes", draft.sizes.filter((_, j) => j !== i))}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="self-start" disabled={draft.sizes.length >= 6}
                onClick={() => set("sizes", [...draft.sizes, { key: newKey(), label: "", price: "" }])}>
                <PlusIcon /> {f.addSize}
              </Button>
            </section>

            <section className={section}>
              <h3 className={h3}>{f.groups}</h3>
              {draft.optionGroups.map((g, gi) => (
                <div key={g.key} className="flex flex-col gap-2.5 rounded-[14px] bg-card p-3">
                  <div className="flex flex-wrap items-start gap-3">
                    <TextField
                      className="min-w-[180px] flex-1"
                      aria-label={f.groupName}
                      placeholder={f.groupPlaceholder}
                      value={g.name}
                      onChange={(e) => setGroup(gi, { name: e.target.value })}
                      error={err(`optionGroups.${gi}.name`)}
                    />
                    <label className="mt-2.5 flex items-center gap-2 text-sm">
                      <Toggle checked={g.required} onCheckedChange={(val) => setGroup(gi, { required: val })} /> {f.required}
                    </label>
                    <label className="mt-2.5 flex items-center gap-2 text-sm">
                      <Toggle checked={g.multiple} onCheckedChange={(val) => setGroup(gi, { multiple: val })} /> {f.multiple}
                    </label>
                    <Button type="button" variant="ghost" size="icon-sm" className="mt-1.5 ml-auto text-danger" aria-label={f.removeGroup}
                      onClick={() => set("optionGroups", draft.optionGroups.filter((_, j) => j !== gi))}>
                      <Trash2Icon />
                    </Button>
                  </div>
                  <LangNames label={f.groupName} value={g} onChange={(patch) => setGroup(gi, patch)}
                    errors={{ en: err(`optionGroups.${gi}.nameEn`), az: err(`optionGroups.${gi}.nameAz`) }} />
                  {err(`optionGroups.${gi}.options`) && <p className="text-xs font-medium text-danger">{err(`optionGroups.${gi}.options`)}</p>}
                  {g.options.map((o, oi) => (
                    <div key={o.key} className="grid grid-cols-[1fr_120px_auto] items-start gap-2 pl-3">
                      <div className="flex flex-col gap-2">
                        <TextField aria-label={f.optionName} placeholder={f.optionName} value={o.name}
                          onChange={(e) => setOption(gi, oi, { name: e.target.value })} error={err(`optionGroups.${gi}.options.${oi}.name`)} />
                        <LangNames label={f.optionName} value={o} onChange={(patch) => setOption(gi, oi, patch)}
                          errors={{ en: err(`optionGroups.${gi}.options.${oi}.nameEn`), az: err(`optionGroups.${gi}.options.${oi}.nameAz`) }} />
                      </div>
                      <TextField aria-label={f.priceDelta} placeholder={f.priceDelta} inputMode="numeric" value={o.priceDelta}
                        onChange={(e) => setOption(gi, oi, { priceDelta: e.target.value.replace(/[^\d]/g, "") })}
                        error={err(`optionGroups.${gi}.options.${oi}.priceDelta`)} />
                      <Button type="button" variant="ghost" size="icon-sm" className="mt-1.5 text-danger" aria-label={f.remove}
                        onClick={() => setGroup(gi, { options: g.options.filter((_, j) => j !== oi) })}>
                        <Trash2Icon />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="ghost" size="sm" className="self-start"
                    onClick={() => setGroup(gi, { options: [...g.options, { key: newKey(), name: "", nameEn: "", nameAz: "", priceDelta: "" }] })}>
                    <PlusIcon /> {f.addOption}
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="self-start" disabled={draft.optionGroups.length >= 10}
                onClick={() => set("optionGroups", [...draft.optionGroups, {
                  key: newKey(), name: "", nameEn: "", nameAz: "", required: false, multiple: false,
                  options: [{ key: newKey(), name: "", nameEn: "", nameAz: "", priceDelta: "" }],
                }])}>
                <PlusIcon /> {f.addGroup}
              </Button>
            </section>
          </div>

          <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
            <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={onClose}>{d.admin.common.cancel}</Button>
            <Button type="submit" size="sm" loading={saving} disabled={uploading}>{d.admin.common.save}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const NAME_KEY = { en: "nameEn", az: "nameAz" } as const;

function LangNames({
  label,
  value,
  onChange,
  errors,
}: {
  label: string;
  value: Names;
  onChange: (patch: Partial<Names>) => void;
  errors: Partial<Record<TranslatedLocale, string>>;
}) {
  const { d, t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-2">
      {TRANSLATED_LOCALES.map((lang) => {
        const name = t(d.admin.common.inLang, { field: label, lang: LOCALE_LABEL[lang] });
        return (
          <TextField key={lang} aria-label={name} placeholder={`${lang.toUpperCase()} · ${value.name || label}`} value={value[NAME_KEY[lang]]}
            onChange={(e) => onChange({ [NAME_KEY[lang]]: e.target.value })} error={errors[lang]} maxLength={40} className="text-sm" />
        );
      })}
    </div>
  );
}
