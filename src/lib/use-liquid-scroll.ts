"use client";

import { type RefObject, useEffect } from "react";

export function useLiquidScroll(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = window.scrollY;
    let push = 0;
    let pos = 0;
    let vel = 0;
    let frame = 0;

    const loop = () => {
      const y = window.scrollY;
      push = Math.max(-1.6, Math.min(1.6, push * 0.82 + (y - last) * 0.035));
      last = y;
      vel = (vel + (push - pos) * 0.16) * 0.74;
      pos = Math.max(-1, Math.min(1, pos + vel));
      const still = Math.abs(pos) < 0.002 && Math.abs(vel) < 0.002 && Math.abs(push) < 0.002;
      el.style.setProperty("--glass-v", still ? "0" : pos.toFixed(3));
      el.style.setProperty("--glass-a", still ? "0" : Math.abs(pos).toFixed(3));
      frame = still ? 0 : requestAnimationFrame(loop);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
