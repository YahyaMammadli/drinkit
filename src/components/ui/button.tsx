import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "dark" | "ghost";
  loading?: boolean;
};

const styles = {
  primary: "bg-primary text-white shadow-primary hover:bg-primary-dark disabled:bg-[#C9D1F2] disabled:shadow-none",
  dark: "bg-ink text-white hover:bg-black",
  ghost: "bg-mist text-ink hover:bg-ice",
};

export function Button({ variant = "primary", loading, className = "", children, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`rounded-full px-6 py-[15px] text-base font-bold transition-colors disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {loading ? "Подождите…" : children}
    </button>
  );
}
