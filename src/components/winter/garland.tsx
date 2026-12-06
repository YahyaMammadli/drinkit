import { cn } from "@/lib/utils";

const COLORS = ["#ff4d6d", "#ffd166", "#5be38a", "#6fd0ff", "#ff9f43"];

/** Гирлянда-лампочки на провисающем проводе. Видна только в зимней теме (класс winter:block). */
export function Garland({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("garland pointer-events-none hidden h-7 overflow-hidden winter:flex", className)}>
      {Array.from({ length: 48 }, (_, i) => (
        <span key={i} className="garland-slot">
          <span
            className="garland-bulb"
            style={{ "--bulb": COLORS[i % COLORS.length], animationDelay: `${(i % 2) * 0.8 + (i % 3) * 0.25}s` } as React.CSSProperties}
          />
        </span>
      ))}
    </div>
  );
}
