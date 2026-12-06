"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Заголовок страницы админки: название, подпись и кнопки справа. */
export function PageHead({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.5px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

/** Переключатель 44×24, как в макете. */
export function Toggle({ className, ...props }: React.ComponentProps<typeof Switch>) {
  return (
    <Switch
      {...props}
      className={cn("h-6 w-11 shrink-0 data-unchecked:bg-faint [&_[data-slot=switch-thumb]]:size-[18px] [&_[data-slot=switch-thumb]]:bg-white [&_[data-slot=switch-thumb]]:data-checked:translate-x-[22px] [&_[data-slot=switch-thumb]]:data-unchecked:translate-x-[2px]", className)}
    />
  );
}

/** Компактное поле ввода с подписью и ошибкой. */
export function TextField({
  label,
  error,
  hint,
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; error?: string; hint?: ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      {label && <span className="text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{label}</span>}
      <input
        aria-invalid={Boolean(error)}
        {...rest}
        className="h-11 w-full min-w-0 rounded-[12px] border-[1.5px] border-transparent bg-muted px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-primary focus:bg-surface aria-invalid:border-danger aria-invalid:bg-danger-soft"
      />
      {error ? <span className="text-xs font-medium text-danger">{error}</span> : hint && <span className="text-xs text-faint">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
  className = "",
}: {
  label?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      {label && <span className="text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{label}</span>}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-invalid={Boolean(error)} aria-label={typeof label === "string" ? label : placeholder} className="h-11 w-full rounded-[12px] border-0 bg-muted px-3.5 text-sm aria-invalid:ring-2 aria-invalid:ring-danger">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
      {error && <span className="text-xs font-medium text-danger">{error}</span>}
    </div>
  );
}

/** Подтверждение необратимого действия (удаление, отмена заказа). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  text?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => Promise<unknown> | void;
}) {
  const { d } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="rounded-[24px] p-6 sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg font-extrabold">{title}</DialogTitle>
          {text && <DialogDescription>{text}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => onOpenChange(false)}>
            {cancelLabel ?? d.admin.common.cancel}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                onOpenChange(false);
              } catch {
                // Ошибку уже показал вызывающий код (toast) — диалог остаётся открытым
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Заглушка загрузки и пустого состояния. */
export const Skeleton = ({ className = "h-64" }: { className?: string }) => (
  <div className={`animate-pulse rounded-[20px] bg-card ${className}`} />
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="rounded-[20px] bg-card p-10 text-center text-sm text-muted-foreground">{children}</div>
);
