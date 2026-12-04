"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2Icon } from "lucide-react"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

/**
 * Кнопка shadcn/ui в стиле drinkit: «таблетка», крупный шрифт, тень у основной кнопки.
 * variant/size — как в shadcn; loading показывает спиннер и блокирует кнопку.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent font-bold whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-primary hover:bg-primary-dark disabled:bg-disabled disabled:shadow-none",
        dark: "bg-coal text-white hover:bg-black disabled:opacity-50",
        secondary: "bg-secondary text-secondary-foreground hover:bg-ice/70 disabled:opacity-50",
        ghost: "bg-muted text-foreground hover:bg-accent disabled:opacity-50",
        outline: "border-border bg-card text-foreground hover:bg-muted disabled:opacity-50",
        onBrand: "bg-white/15 text-white hover:bg-white/25 disabled:opacity-50",
        white: "bg-white text-primary hover:bg-white/90 disabled:opacity-50",
        destructive: "bg-danger-soft text-danger hover:bg-destructive/20 disabled:opacity-50",
        link: "h-auto rounded-none p-0 font-semibold text-link hover:underline",
      },
      size: {
        default: "h-[52px] px-6 text-base",
        sm: "h-9 px-4 text-sm font-semibold",
        lg: "h-14 px-8 text-base",
        icon: "size-10 text-lg",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean }

function Button({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="button"
      data-variant={variant ?? "default"}
      data-size={size ?? "default"}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {asChild ? children : (
        <>
          {loading && <Loader2Icon className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
