"use client";

import { ArrowDownIcon, ArrowUpIcon, PencilIcon, PlusIcon, SnowflakeIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, Empty, PageHead, Skeleton, TextField, Toggle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/client";
import type { AdminCategory } from "@/lib/admin/menu";
import { apiError, http } from "@/lib/http";

type List = { categories: AdminCategory[] };

export function CategoriesAdmin() {
  const { d, t } = useI18n();
  const c = d.admin.categories;
  const [list, setList] = useState<AdminCategory[] | null>(null);
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    let alive = true;
    http
      .get<List>("/admin/categories")
      .then(({ data }) => alive && setList(data.categories))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [d.errors.NETWORK]);

  const fail = (e: unknown) => {
    toast.error(apiError(e, d.errors.NETWORK).message);
  };

  async function move(index: number, dir: -1 | 1) {
    if (!list) return;
    const next = list.slice();
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    const before = list;
    setList(next);
    setMoving(true);
    try {
      const { data } = await http.put<List>("/admin/categories/order", { ids: next.map((x) => x.id) });
      setList(data.categories);
    } catch (e) {
      setList(before);
      fail(e);
    } finally {
      setMoving(false);
    }
  }

  async function toggle(cat: AdminCategory, visible: boolean) {
    try {
      const { data } = await http.patch<List>(`/admin/categories/${cat.id}`, { isHidden: !visible });
      setList(data.categories);
    } catch (e) {
      fail(e);
    }
  }

  async function remove(cat: AdminCategory) {
    try {
      const { data } = await http.delete<List>(`/admin/categories/${cat.id}`);
      setList(data.categories);
      toast.success(c.deleted);
    } catch (e) {
      fail(e);
      throw e;
    }
  }

  return (
    <>
      <PageHead title={c.title} subtitle={c.subtitle}>
        <Button size="sm" onClick={() => setEditing("new")}>
          <PlusIcon /> {c.new}
        </Button>
      </PageHead>

      {!list ? (
        <Skeleton className="h-80" />
      ) : list.length === 0 ? (
        <Empty>{d.admin.common.empty}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                <th className="w-24 px-5 py-3.5"><span className="sr-only">{c.moveUp}</span></th>
                <th className="px-3 py-3.5">{c.columns.name}</th>
                <th className="px-3 py-3.5">{c.columns.products}</th>
                <th className="px-3 py-3.5">{c.columns.visible}</th>
                <th className="px-5 py-3.5"><span className="sr-only">{d.admin.common.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {list.map((cat, i) => (
                <tr key={cat.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5">
                    <div className="flex gap-0.5">
                      <Button variant="ghost" size="icon-sm" aria-label={`${c.moveUp}: ${cat.name}`} disabled={i === 0 || moving} onClick={() => move(i, -1)}>
                        <ArrowUpIcon />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`${c.moveDown}: ${cat.name}`} disabled={i === list.length - 1 || moving} onClick={() => move(i, 1)}>
                        <ArrowDownIcon />
                      </Button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className={`flex items-center gap-2 font-semibold ${cat.isHidden ? "text-muted-foreground" : ""}`}>
                      {cat.name}
                      {cat.winterOnly && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ice px-2 py-0.5 text-[10px] font-extrabold text-primary">
                          <SnowflakeIcon className="size-3" /> {c.winterOnly}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-faint">/{cat.slug}</p>
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{cat.productCount}</td>
                  <td className="px-3 py-2.5">
                    <Toggle checked={!cat.isHidden} onCheckedChange={(v) => toggle(cat, v)} aria-label={`${c.visible}: ${cat.name}`} />
                  </td>
                  <td className="px-5 py-2.5">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" aria-label={`${d.admin.common.edit}: ${cat.name}`} onClick={() => setEditing(cat)}>
                        <PencilIcon />
                      </Button>
                      <Button variant="ghost" size="icon-sm" className="text-danger" aria-label={`${d.admin.common.delete}: ${cat.name}`} onClick={() => setDeleting(cat)}>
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
        <CategoryForm
          key={editing === "new" ? "new" : editing.id}
          category={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(categories) => {
            setList(categories);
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

function CategoryForm({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: (list: AdminCategory[]) => void;
}) {
  const { d } = useI18n();
  const c = d.admin.categories;
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [visible, setVisible] = useState(!category?.isHidden);
  const [winterOnly, setWinterOnly] = useState(category?.winterOnly ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = { name, slug: slug || undefined, isHidden: !visible, winterOnly };
    try {
      const { data } = category
        ? await http.patch<List>(`/admin/categories/${category.id}`, body)
        : await http.post<List>("/admin/categories", body);
      toast.success(category ? c.updated : c.created);
      onSaved(data.categories);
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
      <DialogContent className="rounded-[24px] p-6 sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogTitle className="text-xl font-extrabold">{category ? c.editTitle : c.new}</DialogTitle>
          <DialogDescription className="sr-only">{c.subtitle}</DialogDescription>
          <TextField label={c.name} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={60} autoFocus />
          <TextField
            label={c.slug}
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            error={errors.slug}
            hint={c.slugHint}
            maxLength={60}
            placeholder="coffee"
          />
          <label className="flex items-center gap-3 text-sm font-semibold">
            <Toggle checked={visible} onCheckedChange={setVisible} /> {c.visible}
          </label>
          <label className="flex items-start gap-3 text-sm">
            <Toggle checked={winterOnly} onCheckedChange={setWinterOnly} className="mt-0.5" />
            <span>
              <b className="flex items-center gap-1.5"><SnowflakeIcon className="size-3.5 text-primary" /> {c.winterOnly}</b>
              <span className="text-xs text-muted-foreground">{c.winterOnlyHint}</span>
            </span>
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
