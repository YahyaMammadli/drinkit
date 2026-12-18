"use client";

import { useRef } from "react";
import { useI18n } from "@/i18n/client";

type Props = {
  value: string;
  onChange: (v: string) => void;
  state?: "idle" | "error" | "success";
  length?: number;
  disabled?: boolean;
};

const cellState = {
  idle: "bg-mist border-transparent text-ink focus:border-primary focus:bg-surface",
  error: "border-[#FF5A5A] bg-danger-soft text-danger",
  success: "border-success bg-success-soft text-success",
};

export function CodeInput({ value, onChange, state = "idle", length = 6, disabled }: Props) {
  const { d, t } = useI18n();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const setAt = (i: number, v: string) => {
    const next = digits.slice();
    next[i] = v;
    onChange(next.join("").slice(0, length));
  };

  return (
    <div className="flex gap-2.5" onPaste={(e) => {
      const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
      if (pasted) {
        e.preventDefault();
        onChange(pasted);
        refs.current[Math.min(pasted.length, length - 1)]?.focus();
      }
    }}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={t(d.auth.verify.digit, { n: i + 1 })}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "");
            if (typed.length > 2) {
              const next = digits.slice(0, i).concat(typed.split("")).slice(0, length);
              onChange(next.join(""));
              refs.current[Math.min(next.length, length - 1)]?.focus();
              return;
            }
            const v = typed.slice(-1);
            setAt(i, v);
            if (v) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digit) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft") refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight") refs.current[i + 1]?.focus();
          }}
          className={`h-16 w-full min-w-0 rounded-2xl border-2 text-center text-[28px] font-extrabold outline-none transition-colors ${cellState[state]}`}
        />
      ))}
    </div>
  );
}
