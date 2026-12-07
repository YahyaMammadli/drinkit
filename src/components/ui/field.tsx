"use client";

import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useI18n } from "@/i18n/client";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
};

/** Поле ввода с подписью и ошибкой. У type="password" есть кнопка «показать/скрыть». */
export const Field = forwardRef<HTMLInputElement, Props>(function Field(
  { label, error, hint, id, name, type, className = "", ...rest },
  ref,
) {
  const { d } = useI18n();
  const [visible, setVisible] = useState(false);
  const inputId = id ?? name;
  const isPassword = type === "password";
  const toggleLabel = visible ? d.auth.hidePassword : d.auth.showPassword;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-[13px] font-semibold text-label">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          name={name}
          type={isPassword && visible ? "text" : type}
          aria-invalid={Boolean(error)}
          {...rest}
          className={`w-full min-w-0 rounded-[14px] border-[1.5px] px-4 py-[13px] text-[15px] outline-none transition-colors placeholder:text-faint text-ink focus:border-primary focus:bg-surface ${
            isPassword ? "pr-12" : ""
          } ${error ? "border-[#FF5A5A] bg-danger-soft" : "border-transparent bg-mist"}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={toggleLabel}
            aria-pressed={visible}
            aria-controls={inputId}
            title={toggleLabel}
            className="absolute inset-y-0 right-1.5 my-auto grid size-9 place-items-center rounded-[10px] text-muted-foreground transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
          >
            {visible ? <EyeOffIcon className="size-[18px]" aria-hidden /> : <EyeIcon className="size-[18px]" aria-hidden />}
          </button>
        )}
      </div>
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : hint}
    </div>
  );
});
