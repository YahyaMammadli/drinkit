"use client";

import { useRef } from "react";

type Props = {
  value: string;
  onChange: (v: string) => void;
  state?: "idle" | "error" | "success";
  length?: number;
  disabled?: boolean;
};

const cellState = {
  idle: "bg-mist border-transparent focus:border-primary focus:bg-white",
  error: "border-[#FF5A5A] bg-[#FFF5F5] text-[#C53030]",
  success: "border-success bg-[#F0FAF2] text-success",
};

/** 6 ячеек для кода из письма. Вставка из буфера раскладывает код по ячейкам. */
export function CodeInput({ value, onChange, state = "idle", length = 6, disabled }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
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
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Цифра ${i + 1}`}
          maxLength={1}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(-1);
            setAt(i, v);
            if (v) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft") refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight") refs.current[i + 1]?.focus();
          }}
          className={`h-16 w-full min-w-0 rounded-2xl border-2 text-center text-[28px] font-extrabold outline-none transition-colors ${cellState[state]}`}
        />
      ))}
    </div>
  );
}
