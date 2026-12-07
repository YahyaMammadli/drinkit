"use client";

import { UserMinusIcon, UserPlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, Empty, PageHead, SelectField, Skeleton, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { StaffRow } from "@/lib/admin/staff";
import { apiError, http } from "@/lib/http";

type Payload = { admins: StaffRow[]; shops: { id: string; name: string }[] };

export function AdminsAdmin() {
  const { d, t } = useI18n();
  const a = d.admin.admins;
  const [data, setData] = useState<Payload | null>(null);
  const [email, setEmail] = useState("");
  const [shopId, setShopId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState<StaffRow | null>(null);

  useEffect(() => {
    let alive = true;
    http
      .get<Payload>("/admin/admins")
      .then(({ data: p }) => alive && setData(p))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [d.errors.NETWORK]);

  async function assign(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const { data: p } = await http.post<Payload>("/admin/admins", { email, shopId });
      setData(p);
      setEmail("");
      toast.success(a.assigned);
    } catch (e2) {
      const ae = apiError(e2, d.errors.NETWORK);
      setErrors(ae.fields);
      toast.error(ae.message);
    } finally {
      setSaving(false);
    }
  }

  async function moveTo(user: StaffRow, id: string) {
    try {
      const { data: p } = await http.patch<Payload>(`/admin/admins/${user.id}`, { shopId: id });
      setData(p);
      toast.success(a.moved);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    }
  }

  async function revoke(user: StaffRow) {
    try {
      const { data: p } = await http.delete<Payload>(`/admin/admins/${user.id}`);
      setData(p);
      toast.success(a.revoked);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
      throw e;
    }
  }

  if (!data) {
    return (
      <>
        <PageHead title={a.title} subtitle={a.subtitle} />
        <Skeleton className="h-80" />
      </>
    );
  }

  const shopOptions = data.shops.map((s) => ({ value: s.id, label: s.name }));

  return (
    <>
      <PageHead title={a.title} subtitle={a.subtitle} />

      <form onSubmit={assign} className="flex flex-col gap-3 rounded-[20px] bg-card p-5">
        <h2 className="text-base font-bold">{a.assign}</h2>
        {data.shops.length === 0 ? (
          <p className="text-sm text-muted-foreground">{a.noShops}</p>
        ) : (
          <div className="grid items-start gap-3 md:grid-cols-[1fr_260px_auto]">
            <TextField
              label={a.email}
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              hint={a.emailHint}
              placeholder="user@drinkit.com"
            />
            <SelectField label={a.shop} value={shopId} onChange={setShopId} placeholder={a.shop} options={shopOptions} error={errors.shopId} />
            <Button type="submit" size="sm" loading={saving} className="md:mt-[22px] md:h-11">
              <UserPlusIcon /> {a.assign}
            </Button>
          </div>
        )}
      </form>

      {data.admins.length === 0 ? (
        <Empty>{d.admin.common.empty}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b-2 border-border text-left text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">
                <th className="px-5 py-3.5">{a.columns.user}</th>
                <th className="px-3 py-3.5">{a.columns.role}</th>
                <th className="px-3 py-3.5">{a.columns.shop}</th>
                <th className="px-5 py-3.5"><span className="sr-only">{d.admin.common.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {data.admins.map((u) => {
                const isSuper = u.role === "SUPERADMIN";
                return (
                  <tr key={u.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-ice font-bold text-link">
                          {u.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <b className="block truncate">{u.name}</b>
                          <small className="text-xs text-muted-foreground">{u.email}</small>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-[0.3px] ${isSuper ? "bg-coal text-lime" : "bg-ice text-link"}`}>
                        {d.admin.roles[u.role]}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {isSuper ? (
                        <span className="text-muted-foreground">{a.allShops}</span>
                      ) : (
                        <SelectField className="w-56" value={u.shop?.id ?? ""} onChange={(id) => moveTo(u, id)} placeholder={a.shop} options={shopOptions} />
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {!isSuper && (
                        <Button variant="ghost" size="sm" className="text-danger" onClick={() => setRevoking(u)}>
                          <UserMinusIcon /> {a.revoke}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(revoking)}
        onOpenChange={(v) => !v && setRevoking(null)}
        title={revoking ? t(a.revokeConfirm, { name: revoking.name }) : ""}
        text={a.revokeText}
        confirmLabel={a.revoke}
        onConfirm={() => (revoking ? revoke(revoking) : undefined)}
      />
    </>
  );
}
