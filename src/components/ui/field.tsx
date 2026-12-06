import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
};

export const Field = forwardRef<HTMLInputElement, Props>(function Field(
  { label, error, hint, id, name, className = "", ...rest },
  ref,
) {
  const inputId = id ?? name;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-[13px] font-semibold text-label">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        name={name}
        aria-invalid={Boolean(error)}
        {...rest}
        className={`w-full min-w-0 rounded-[14px] border-[1.5px] px-4 py-[13px] text-[15px] outline-none transition-colors placeholder:text-faint text-ink focus:border-primary focus:bg-surface ${
          error ? "border-[#FF5A5A] bg-danger-soft" : "border-transparent bg-mist"
        }`}
      />
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : hint}
    </div>
  );
});
