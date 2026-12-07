"use client";

import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, Empty, PageHead, SelectField, Skeleton, Toggle } from "@/components/admin/ui";
import { MenuKindTag } from "@/components/menu/menu-kind";
import { ProductVisual } from "@/components/menu/product-visual";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { AdminCategory, AdminProduct } from "@/lib/admin/menu";
import { useMoney } from "@/lib/currency/use-money";
import { apiError, http } from "@/lib/http";
import { MENU_KINDS, type MenuKind } from "@/lib/menu/kinds";
import { localName } from "@/lib/menu/localize";
import { MenuSwitches } from "./menu-switches";
import { ProductForm } from "./product-form";

const ALL = "__all";

export function MenuAdmin() {
  const { d, t, locale } = useI18n();
  const m = d.admin.menu;
  const { rub } = useMoney();
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [menu, setMenu] = useState<MenuKind | typeof ALL>(ALL);
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);

  useEffect(() => {
    let alive = true;
    http
      .get<{ products: AdminProduct[]; categories: AdminCategory[] }>("/admin/products")
      .then(({ data }) => {
        if (!alive) return;
        setProducts(data.products);
        setCategories(data.categories);
      })
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [d.errors.NETWORK]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (products ?? []).filter(
      (p) =>
        (category === ALL || p.categoryId === category) &&
        (menu === ALL || p.menu === menu) &&
        (!q || [p.name, p.nameEn, p.nameAz].some((n) => n.toLowerCase().includes(q))),
    );
  }, [products, query, category, menu]);

  const counts = useMemo(() => {
    const c: Partial<Record<MenuKind, number>> = {};
    for (const p of products ?? []) c[p.menu] = (c[p.menu] ?? 0) + 1;
    return c;
  }, [products]);

  const hidden = new Set(categories.filter((c) => c.isHidden).map((c) => c.id));

  async function toggleStop(p: AdminProduct, isAvailable: boolean) {
    // Оптимистично: переключатель реагирует сразу, при ошибке откатываем
    setProducts((list) => list && list.map((x) => (x.id === p.id ? { ...x, isAvailable } : x)));
    try {
      await http.patch(`/admin/products/${p.id}`, { isAvailable });
      toast.success(t(isAvailable ? m.stopOff : m.stopOn, { name: localName(p, locale) }));
    } catch (e) {
      setProducts((list) => list && list.map((x) => (x.id === p.id ? { ...x, isAvailable: !isAvailable } : x)));
      toast.error(apiError(e, d.errors.NETWORK).message);
    }
  }

  async function remove(p: AdminProduct) {
    try {
      await http.delete(`/admin/products/${p.id}`);
      setProducts((list) => list && list.filter((x) => x.id !== p.id));
      toast.success(m.form.deleted);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
      throw e;
    }
  }

  function saved(p: AdminProduct, created: boolean) {
    setProducts((list) => (list ? (created ? [...list, p] : list.map((x) => (x.id === p.id ? p : x))) : [p]));
    setEditing(null);
  }

  return (
    <>
      <PageHead title={m.title} subtitle={m.subtitle}>
        <Button size="sm" onClick={() => setEditing("new")} disabled={!categories.length} title={categories.length ? undefined : m.noCategories}>
          <PlusIcon /> {m.newProduct}
        </Button>
      </PageHead>

      <MenuSwitches counts={counts} />

      <div className="flex flex-wrap gap-2.5">
        <label className="relative min-w-[220px] flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
          <span className="sr-only">{m.search}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={m.search}
            className="h-11 w-full rounded-full bg-card pr-4 pl-10 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
        </label>
        <SelectField
          className="w-56"
          value={category}
          onChange={setCategory}
          placeholder={m.allCategories}
          options={[{ value: ALL, label: m.allCategories }, ...categories.map((c) => ({ value: c.id, label: localName(c, locale) }))]}
        />
        <SelectField
          className="w-56"
          value={menu}
          onChange={(v) => setMenu(v as MenuKind | typeof ALL)}
          placeholder={m.allMenus}
          options={[{ value: ALL, label: m.allMenus }, ...MENU_KINDS.map((k) => ({ value: k, label: d.menu.kinds[k] }))]}
        />
      </div>

      {!products ? (
        <Skeleton className="h-96" />
      ) : visible.length === 0 ? (
        <Empty>{categories.length ? m.empty : m.noCategories}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                <th className="px-5 py-3.5">{m.columns.product}</th>
                <th className="px-3 py-3.5">{m.columns.category}</th>
                <th className="px-3 py-3.5">{m.columns.menu}</th>
                <th className="px-3 py-3.5">{m.columns.price}</th>
                <th className="px-3 py-3.5">{m.columns.available}</th>
                <th className="px-5 py-3.5"><span className="sr-only">{d.admin.common.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p, i) => {
                const min = Math.min(...p.sizes.map((s) => s.price));
                return (
                  <tr key={p.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <ProductVisual name={localName(p, locale)} imageUrl={p.imageUrl} index={i} className="size-10 shrink-0 rounded-[10px]" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {localName(p, locale)}
                            {p.newUntil && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-extrabold text-coal">{d.menu.badgeNew}</span>}
                            {p.badge === "HIT" && <span className="ml-2 rounded-full bg-orange px-2 py-0.5 text-[10px] font-extrabold text-white">{d.menu.badgeHit}</span>}
                            {!p.isAvailable && <span className="ml-2 rounded-full bg-pink px-2 py-0.5 text-[10px] font-extrabold text-danger">{m.stop}</span>}
                          </p>
                          {hidden.has(p.categoryId) && <p className="text-xs text-faint">{m.hiddenCategory}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{localName(p.category, locale)}</td>
                    <td className="px-3 py-3"><MenuKindTag kind={p.menu} /></td>
                    <td className="px-3 py-3 font-semibold whitespace-nowrap">{p.sizes.length ? rub(min) : "—"}</td>
                    <td className="px-3 py-3">
                      <Toggle checked={p.isAvailable} onCheckedChange={(v) => toggleStop(p, v)} aria-label={`${m.columns.available}: ${localName(p, locale)}`} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`${d.admin.common.edit}: ${localName(p, locale)}`} onClick={() => setEditing(p)}>
                          <PencilIcon />
                        </Button>
                        <Button variant="ghost" size="icon-sm" className="text-danger" aria-label={`${d.admin.common.delete}: ${localName(p, locale)}`} onClick={() => setDeleting(p)}>
                          <Trash2Icon />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          categories={categories}
          defaultCategoryId={category !== ALL ? category : categories[0]?.id}
          defaultMenu={menu !== ALL ? menu : undefined}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={deleting ? t(d.admin.common.confirmDelete, { name: localName(deleting, locale) }) : ""}
        text={d.admin.common.cannotUndo}
        confirmLabel={d.admin.common.delete}
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
      />
    </>
  );
}
