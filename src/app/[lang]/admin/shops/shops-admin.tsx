"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { TranslationFields, type TranslatedLocale } from "@/components/admin/translation-fields";
import { ConfirmDialog, Empty, PageHead, Skeleton, TextField, Toggle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import type { AdminShopRow } from "@/lib/admin/staff";
import { apiError, http } from "@/lib/http";

type List = { shops: AdminShopRow[] };

export function ShopsAdmin() {
  const { d, t } = useI18n();
  const s = d.admin.shops;
  const [list, setList] = useState<AdminShopRow[] | null>(null);
  const [editing, setEditing] = useState<AdminShopRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminShopRow | null>(null);

  useEffect(() => {
    let alive = true;
    http
      .get<List>("/admin/shops")
      .then(({ data }) => alive && setList(data.shops))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [d.errors.NETWORK]);

  async function toggle(shop: AdminShopRow, acceptsOrders: boolean) {
    try {
      const { data } = await http.patch<List>(`/admin/shops/${shop.id}`, { acceptsOrders });
      setList(data.shops);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    }
  }

  async function remove(shop: AdminShopRow) {
    try {
      const { data } = await http.delete<List>(`/admin/shops/${shop.id}`);
      setList(data.shops);
      toast.success(s.deleted);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
      throw e;
    }
  }

  return (
    <>
      <PageHead title={s.title} subtitle={s.subtitle}>
        <Button size="sm" onClick={() => setEditing("new")}>
          <PlusIcon /> {s.new}
        </Button>
      </PageHead>

      {!list ? (
        <Skeleton className="h-64" />
      ) : list.length === 0 ? (
        <Empty>{d.admin.common.empty}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                <th className="px-5 py-3.5">{s.columns.name}</th>
                <th className="px-3 py-3.5">{s.columns.hours}</th>
                <th className="px-3 py-3.5">{s.columns.admins}</th>
                <th className="px-3 py-3.5">{s.columns.orders}</th>
                <th className="px-3 py-3.5">{s.columns.accepts}</th>
                <th className="px-5 py-3.5"><span className="sr-only">{d.admin.common.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {list.map((shop) => (
                <tr key={shop.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <p className="font-semibold">{shop.name}</p>
                    <p className="text-xs text-muted-foreground">{shop.address}</p>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{shop.openingHours}</td>
                  <td className="px-3 py-3 text-muted-foreground">{shop.adminCount}</td>
                  <td className="px-3 py-3 text-muted-foreground">{shop.orderCount}</td>
                  <td className="px-3 py-3">
                    <Toggle checked={shop.acceptsOrders} onCheckedChange={(v) => toggle(shop, v)} aria-label={`${s.accepts}: ${shop.name}`} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" aria-label={`${d.admin.common.edit}: ${shop.name}`} onClick={() => setEditing(shop)}>
                        <PencilIcon />
                      </Button>
                      <Button variant="ghost" size="icon-sm" className="text-danger" aria-label={`${d.admin.common.delete}: ${shop.name}`} onClick={() => setDeleting(shop)}>
                        <Trash2Icon />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ShopForm
          key={editing === "new" ? "new" : editing.id}
          shop={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(shops) => {
            setList(shops);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={deleting ? t(d.admin.common.confirmDelete, { name: deleting.name }) : ""}
        text={d.admin.common.cannotUndo}
        confirmLabel={d.admin.common.delete}
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
      />
    </>
  );
}

function ShopForm({ shop, onClose, onSaved }: { shop: AdminShopRow | null; onClose: () => void; onSaved: (l: AdminShopRow[]) => void }) {
  const { d } = useI18n();
  const s = d.admin.shops;
  const [form, setForm] = useState({
    name: shop?.name ?? "",
    nameEn: shop?.nameEn ?? "",
    nameAz: shop?.nameAz ?? "",
    address: shop?.address ?? "",
    addressEn: shop?.addressEn ?? "",
    addressAz: shop?.addressAz ?? "",
    openingHours: shop?.openingHours ?? "08:00–22:00",
    openingHoursEn: shop?.openingHoursEn ?? "",
    openingHoursAz: shop?.openingHoursAz ?? "",
    acceptsOrders: shop?.acceptsOrders ?? true,
  });
  const translated = (field: "name" | "address" | "openingHours", label: string, maxLength: number) => ({
    label,
    maxLength,
    values: { en: form[`${field}En`], az: form[`${field}Az`] },
    onChange: (lang: TranslatedLocale, value: string) => set(`${field}${lang === "en" ? "En" : "Az"}`, value),
    errors: { en: errors[`${field}En`], az: errors[`${field}Az`] },
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const { data } = shop ? await http.patch<List>(`/admin/shops/${shop.id}`, form) : await http.post<List>("/admin/shops", form);
      toast.success(shop ? s.updated : s.created);
      onSaved(data.shops);
    } catch (e2) {
      const ae = apiError(e2, d.errors.NETWORK);
      setErrors(ae.fields);
      toast.error(ae.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] p-6 sm:max-w-xl">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogTitle className="text-xl font-extrabold">{shop ? s.editTitle : s.new}</DialogTitle>
          <DialogDescription className="sr-only">{s.subtitle}</DialogDescription>
          <TextField label={s.name} value={form.name} onChange={(e) => set("name", e.target.value)} error={errors.name} maxLength={80} autoFocus />
          <TextField label={s.address} value={form.address} onChange={(e) => set("address", e.target.value)} error={errors.address} maxLength={160} />
          <TextField
            label={s.hours}
            value={form.openingHours}
            onChange={(e) => set("openingHours", e.target.value)}
            error={errors.openingHours}
            placeholder={s.hoursPlaceholder}
            maxLength={40}
          />
          <TranslationFields fields={[translated("name", s.name, 80), translated("address", s.address, 160), translated("openingHours", s.hours, 40)]} />
          <label className="flex items-center gap-3 text-sm font-semibold">
            <Toggle checked={form.acceptsOrders} onCheckedChange={(v) => set("acceptsOrders", v)} /> {s.accepts}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={onClose}>{d.admin.common.cancel}</Button>
            <Button type="submit" size="sm" loading={saving}>{d.admin.common.save}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
