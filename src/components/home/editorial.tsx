import Image from "next/image";
import { cn } from "@/lib/utils";

export const WRAP = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14";

export function SectionLabel({ index, label, className }: { index: number; label: string; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-[11px] font-bold tracking-[0.16em] uppercase", className)}>
      <span className="text-primary tabular-nums winter:text-berry">{String(index).padStart(2, "0")}</span>
      <span aria-hidden className="h-px w-10 bg-current opacity-30" />
      <span className="opacity-70">{label}</span>
    </p>
  );
}

export function DisplayTitle({ children, as: Tag = "h2", className }: { children: React.ReactNode; as?: "h1" | "h2" | "h3"; className?: string }) {
  return (
    <Tag className={cn("text-[clamp(2.5rem,6.2vw,5.75rem)] leading-[0.94] font-extrabold tracking-[-0.05em] text-balance", className)}>
      {children}
    </Tag>
  );
}

export function SectionHead({ index, label, title, children, className }: { index: number; label: string; title: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-6 lg:grid-cols-[1fr_minmax(0,420px)] lg:items-end lg:gap-16", className)}>
      <div>
        <SectionLabel index={index} label={label} />
        <DisplayTitle className="mt-6">{title}</DisplayTitle>
      </div>
      {children && <div className="text-lg leading-relaxed text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Photo({ src, alt, sizes, className, imgClassName, preload, parallax }: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  preload?: boolean;
  parallax?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-coal/10", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={preload}
        className={cn("object-cover transition-transform duration-[1.2s] ease-(--ease-editorial)", parallax && "parallax", imgClassName)} />
    </div>
  );
}

export function RoundBadge({ text, children, className }: { text: string; children: React.ReactNode; className?: string }) {
  const id = `badge-${text.length}`;
  return (
    <div className={cn("relative grid size-32 place-items-center rounded-full md:size-40", className)}>
      <svg viewBox="0 0 160 160" aria-hidden className="absolute inset-0 size-full animate-spin-slow">
        <defs>
          <path id={id} d="M80 80m-62 0a62 62 0 1 1 124 0a62 62 0 1 1-124 0" />
        </defs>
        <text className="fill-current text-[13px] font-bold tracking-[0.18em] uppercase">
          <textPath href={`#${id}`} textLength="380">{`${text} · ${text} · `}</textPath>
        </text>
      </svg>
      {children}
    </div>
  );
}
