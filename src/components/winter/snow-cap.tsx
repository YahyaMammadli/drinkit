import { cn } from "@/lib/utils";

/**
 * Снежная шапка по верхнему краю карточки. Родителю нужны relative и overflow-hidden.
 * seasonal — показывать только в зимней теме (для обычных карточек сайта).
 */
export function SnowCap({ seasonal = false, className }: { seasonal?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 26"
      preserveAspectRatio="none"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 z-[1] h-5 w-full drop-shadow-[0_2px_2px_rgba(80,110,190,0.18)]",
        seasonal && "hidden winter:block",
        className,
      )}
    >
      <path d="M0 0h200v10c-8 0-10 9-18 9s-8-7-16-7-10 12-20 12-9-10-18-10-8 6-16 6-10-9-20-9-9 13-19 13-8-9-17-9-10 6-18 6-8-10-18-10-8 6-12 6-8-6-14-6-8 5-14 5z" className="fill-white dark:fill-[#e6eeff]" />
    </svg>
  );
}
