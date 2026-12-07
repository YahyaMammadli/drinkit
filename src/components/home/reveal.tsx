"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

/** Виден ли элемент на экране. once — перестать следить после первого появления. */
export function useInView<T extends Element>(ref: RefObject<T | null>, { once = false, threshold = 0.2 } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && once) io.disconnect();
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, threshold]);
  return inView;
}

/** Блок плавно поднимается, когда до него доходит прокрутка (стили .reveal в globals.css). */
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useInView(ref, { once: true, threshold: 0.15 });
  return (
    <div ref={ref} data-shown={shown || undefined} style={delay ? { transitionDelay: `${delay}ms` } : undefined} className={cn("reveal", className)}>
      {children}
    </div>
  );
}

/** Заголовок секции: маленькая подпись и крупный текст. */
export function SectionTitle({ kicker, title, className }: { kicker: string; title: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-sm font-semibold text-muted-foreground">{kicker}</p>
      <h2 className="mt-2 text-4xl leading-[1.05] font-extrabold tracking-[-1.5px] md:text-5xl">{title}</h2>
    </div>
  );
}
