"use client";

import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; vy: number; vx: number; phase: number; sway: number; sprite: number; spin: number; angle: number };

/** Спрайты снежинок рисуем один раз: мягкие точки и кристаллы с шестью лучами. */
function makeSprites() {
  const sprites: HTMLCanvasElement[] = [];
  for (let kind = 0; kind < 3; kind++) {
    const c = document.createElement("canvas");
    const size = 64;
    c.width = c.height = size;
    const g = c.getContext("2d")!;
    const m = size / 2;
    if (kind === 0) {
      // мягкий шарик: белый центр и голубой край, чтобы снег был виден и на белом фоне
      const grad = g.createRadialGradient(m, m, 0, m, m, m);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.55, "rgba(255,255,255,0.95)");
      grad.addColorStop(0.8, "rgba(170,196,245,0.55)");
      grad.addColorStop(1, "rgba(170,196,245,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(m, m, m, 0, Math.PI * 2);
      g.fill();
    } else {
      // кристалл
      g.translate(m, m);
      g.lineCap = "round";
      for (const [color, width] of [["rgba(140,170,235,0.55)", 7], ["#ffffff", 3.5]] as const) {
        g.strokeStyle = color;
        g.lineWidth = width;
        for (let i = 0; i < 6; i++) {
          g.save();
          g.rotate((i * Math.PI) / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -m + 6);
          if (kind === 1) {
            g.moveTo(0, -m * 0.5);
            g.lineTo(-m * 0.22, -m * 0.72);
            g.moveTo(0, -m * 0.5);
            g.lineTo(m * 0.22, -m * 0.72);
          } else {
            g.moveTo(0, -m * 0.35);
            g.lineTo(-m * 0.18, -m * 0.5);
            g.moveTo(0, -m * 0.35);
            g.lineTo(m * 0.18, -m * 0.5);
            g.moveTo(0, -m * 0.62);
            g.lineTo(-m * 0.14, -m * 0.76);
            g.moveTo(0, -m * 0.62);
            g.lineTo(m * 0.14, -m * 0.76);
          }
          g.stroke();
          g.restore();
        }
      }
    }
    sprites.push(c);
  }
  return sprites;
}

/**
 * Снегопад поверх страницы. Не перехватывает клики; снежинки разлетаются от курсора.
 * density — множитель количества (в админке снега меньше).
 */
export function Snowfall({ density = 1 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sprites = makeSprites();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0 };

    const spawn = (anywhere: boolean): Flake => {
      const big = Math.random() < 0.18;
      const r = big ? 5 + Math.random() * 6 : 1.4 + Math.random() * 2.8;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -20 - Math.random() * 40,
        r,
        vy: 0.35 + r * 0.12 + Math.random() * 0.35,
        vx: 0,
        phase: Math.random() * Math.PI * 2,
        sway: 0.3 + Math.random() * 0.7,
        sprite: big ? 1 + Math.floor(Math.random() * 2) : 0,
        spin: (Math.random() - 0.5) * 0.02,
        angle: Math.random() * Math.PI,
      };
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(200, (w * h) / 9000) * density);
      while (flakes.length < target) flakes.push(spawn(true));
      flakes = flakes.slice(0, target);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      pointer.vx = e.clientX - pointer.x;
      pointer.vy = e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };

    let raf = 0;
    let t = 0;
    const frame = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        // отталкивание от курсора: чем ближе, тем сильнее; плюс немного «ветра» от движения мыши
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 120 * 120) {
          const dist = Math.sqrt(dist2) || 1;
          const force = (1 - dist / 120) * 0.9;
          f.vx += (dx / dist) * force + pointer.vx * 0.015;
          f.y += (dy / dist) * force * 1.5;
        }
        f.vx *= 0.94;
        f.x += Math.sin(t * 0.01 * f.sway + f.phase) * 0.45 + f.vx;
        f.y += f.vy;
        f.angle += f.spin;
        if (f.y > h + 20 || f.x < -40 || f.x > w + 40) Object.assign(f, spawn(false));

        const size = f.r * 2;
        ctx.globalAlpha = f.sprite ? 0.95 : 0.9;
        if (f.sprite) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.drawImage(sprites[f.sprite], -f.r, -f.r, size, size);
          ctx.restore();
        } else {
          ctx.drawImage(sprites[0], f.x - f.r, f.y - f.r, size, size);
        }
      }
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;
      raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [density]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40" />;
}
