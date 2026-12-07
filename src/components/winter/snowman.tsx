"use client";

import { XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { useSeason } from "@/stores/season";

const W = 92;
const GRAVITY = 2600;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Глаза: белок и зрачок. Зрачок сдвигается не дальше, чем помещается внутри белка. */
const EYE = { y: 33, white: 3.6, pupil: 2.1 } as const;
const PUPIL_TRAVEL = EYE.white - EYE.pupil - 0.1;

type Phys = {
  x: number;
  y: number; // высота над «землёй» (низ экрана)
  vx: number;
  vy: number;
  tilt: number;
  squash: number;
  squashV: number;
  dragging: boolean;
  grabX: number;
  grabY: number;
  samples: { x: number; y: number; t: number }[];
  downAt: { x: number; y: number; t: number } | null;
};

/**
 * Снеговик внизу экрана. Его можно тащить и подбрасывать: он падает, подпрыгивает и
 * сплющивается при приземлении, наклоняется по ходу движения, следит глазами за курсором,
 * моргает, а по клику подпрыгивает и говорит что-нибудь новогоднее.
 */
export function Snowman() {
  const { d } = useI18n();
  const s = d.winter.snowman;
  const setSnowman = useSeason((st) => st.setSnowman);

  const wrap = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pupils = useRef<SVGGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const armL = useRef<SVGPathElement>(null);
  const armR = useRef<SVGPathElement>(null);
  const scarf = useRef<SVGPathElement>(null);
  const hat = useRef<SVGGElement>(null);
  const smile = useRef<SVGGElement>(null);
  const oh = useRef<SVGEllipseElement>(null);
  const phys = useRef<Phys>({ x: 24, y: 0, vx: 0, vy: 0, tilt: 0, squash: 1, squashV: 0, dragging: false, grabX: 0, grabY: 0, samples: [], downAt: null });
  const raf = useRef(0);
  const last = useRef(0);
  const phraseIndex = useRef(-1);
  const [bubble, setBubble] = useState<{ text: string; key: number } | null>(null);
  const [right, setRight] = useState(false);

  const say = () => {
    // следующая фраза — не та же самая, что сейчас
    let i = Math.floor(Math.random() * s.phrases.length);
    if (i === phraseIndex.current) i = (i + 1) % s.phrases.length;
    phraseIndex.current = i;
    setBubble({ text: s.phrases[i], key: Date.now() });
  };

  useEffect(() => {
    if (!bubble) return;
    const id = setTimeout(() => setBubble(null), 2800);
    return () => clearTimeout(id);
  }, [bubble]);

  /** Отрисовка текущего состояния — напрямую в style/атрибуты, без ре-рендера React. */
  const paint = () => {
    const p = phys.current;
    if (!wrap.current || !body.current) return;
    wrap.current.style.transform = `translate3d(${p.x}px, ${-p.y}px, 0)`;
    const sx = 1 + (1 - p.squash) * 0.9;
    body.current.style.transform = `rotate(${p.tilt}deg) scale(${sx}, ${p.squash})`;
    const flying = p.dragging || p.y > 4;
    armL.current?.setAttribute("transform", `rotate(${flying ? 38 : 0} 30 74)`);
    armR.current?.setAttribute("transform", `rotate(${flying ? -38 : 0} 62 74)`);
    scarf.current?.setAttribute("transform", `rotate(${clamp(-p.vx / 30, -35, 35)} 54 60)`);
    hat.current?.setAttribute("transform", `translate(0 ${p.vy > 0 && !p.dragging ? -clamp(p.vy / 70, 0, 10) : 0})`);
    if (smile.current && oh.current) {
      smile.current.style.display = flying ? "none" : "";
      oh.current.style.display = flying ? "" : "none";
    }
    setRight(p.x > window.innerWidth / 2);
  };

  const tick = (t: number) => {
    const p = phys.current;
    const dt = Math.min(0.033, (t - (last.current || t)) / 1000);
    last.current = t;
    const maxX = window.innerWidth - W;

    if (!p.dragging) {
      const airborne = p.y > 0 || p.vy > 0;
      if (airborne) {
        p.vy -= GRAVITY * dt;
        p.y += p.vy * dt;
      }
      p.x += p.vx * dt;
      if (p.y <= 0) {
        p.y = 0;
        if (p.vy < -150) {
          // приземление: сплющиться и немного подпрыгнуть
          p.squashV -= clamp(-p.vy / 9000, 0.03, 0.12);
          p.vy = -p.vy * 0.32;
          if (p.vy < 120) p.vy = 0;
          p.vx *= 0.75;
        } else {
          p.vy = 0;
        }
        p.vx *= Math.pow(0.02, dt); // трение о снег
      }
      if (p.x < 0 || p.x > maxX) {
        p.x = clamp(p.x, 0, maxX);
        p.vx = -p.vx * 0.45;
        p.squashV -= 0.04;
      }
      p.y = Math.min(p.y, window.innerHeight - 160);
    } else {
      p.vx *= 0.85; // остановили руку — снеговик выпрямляется
    }

    const targetTilt = clamp(p.vx / 45, -24, 24);
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 10);
    // пружина «желе»
    p.squashV += (1 - p.squash) * 0.18 - p.squashV * 0.18;
    p.squash = clamp(p.squash + p.squashV, 0.7, 1.15);

    paint();
    const settled =
      !p.dragging && p.y === 0 && p.vy === 0 && Math.abs(p.vx) < 2 && Math.abs(p.squash - 1) < 0.002 && Math.abs(p.squashV) < 0.002 && Math.abs(p.tilt) < 0.2;
    if (settled) {
      p.vx = 0;
      p.tilt = 0;
      p.squash = 1;
      paint();
      raf.current = 0;
      last.current = 0;
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  };

  // глаза следят за курсором и иногда моргают
  useEffect(() => {
    const look = (e: PointerEvent) => {
      const r = wrap.current?.getBoundingClientRect();
      if (!r || !pupils.current) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + EYE.y);
      const len = Math.hypot(dx, dy) || 1;
      // плавно до края белка: зрачок не выходит за глаз и не прячется под шапку
      const k = Math.min(1, len / 200) * PUPIL_TRAVEL;
      pupils.current.setAttribute("transform", `translate(${(dx / len) * k} ${(dy / len) * k})`);
    };
    let blinkTimer = 0;
    const blink = () => {
      eyes.current?.setAttribute("transform", `translate(0 ${EYE.y}) scale(1 0.1) translate(0 ${-EYE.y})`);
      setTimeout(() => eyes.current?.removeAttribute("transform"), 130);
      blinkTimer = window.setTimeout(blink, 2500 + Math.random() * 3500);
    };
    blinkTimer = window.setTimeout(blink, 2000);
    window.addEventListener("pointermove", look, { passive: true });
    const onResize = () => {
      phys.current.x = clamp(phys.current.x, 0, window.innerWidth - W);
      paint();
    };
    window.addEventListener("resize", onResize);
    paint();
    return () => {
      window.removeEventListener("pointermove", look);
      window.removeEventListener("resize", onResize);
      clearTimeout(blinkTimer);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  const hop = () => {
    const p = phys.current;
    if (p.y > 0) return;
    p.vy = 760;
    p.squashV += 0.06;
    say();
    wake();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const p = phys.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    p.dragging = true;
    p.grabX = e.clientX - p.x;
    p.grabY = window.innerHeight - e.clientY - p.y;
    p.vx = p.vy = 0;
    p.samples = [{ x: p.x, y: p.y, t: performance.now() }];
    p.downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    p.squashV -= 0.05;
    wake();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = phys.current;
    if (!p.dragging) return;
    const now = performance.now();
    const prevX = p.x;
    p.x = clamp(e.clientX - p.grabX, 0, window.innerWidth - W);
    p.y = clamp(window.innerHeight - e.clientY - p.grabY, 0, window.innerHeight - 160);
    p.samples.push({ x: p.x, y: p.y, t: now });
    p.samples = p.samples.filter((smp) => now - smp.t < 90);
    p.vx = (p.x - prevX) * 60; // для наклона во время перетаскивания
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = phys.current;
    if (!p.dragging) return;
    p.dragging = false;
    const down = p.downAt;
    const now = performance.now();
    const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 99;
    if (down && moved < 6 && now - down.t < 350) {
      hop();
      return;
    }
    // бросок: скорость по последним ~90 мс движения
    const first = p.samples[0];
    const span = first ? (now - first.t) / 1000 : 0;
    if (first && span > 0.01) {
      p.vx = clamp((p.x - first.x) / span, -2200, 2200);
      p.vy = clamp((p.y - first.y) / span, -1500, 1900);
    }
    if (p.vy > 500 || Math.abs(p.vx) > 900) say();
    wake();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const p = phys.current;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      p.vx += e.key === "ArrowLeft" ? -500 : 500;
      wake();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      hop();
    }
  };

  return (
    <div ref={wrap} className="group fixed bottom-1 left-0 z-[25] w-[92px] will-change-transform select-none">
      {bubble && (
        <div
          key={bubble.key}
          role="status"
          className={`absolute bottom-full mb-1 w-max max-w-[220px] animate-in rounded-[16px] bg-white px-3.5 py-2 text-sm font-bold text-coal shadow-[0_10px_30px_rgba(20,30,90,0.25)] fade-in zoom-in-90 ${
            right ? "right-2 rounded-br-[4px]" : "left-2 rounded-bl-[4px]"
          }`}
        >
          {bubble.text}
        </div>
      )}
      <div
        ref={body}
        role="button"
        tabIndex={0}
        aria-label={s.label}
        title={s.label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="origin-bottom cursor-grab touch-none rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing"
      >
        <svg viewBox="0 0 92 128" className="block h-auto w-full drop-shadow-[0_6px_10px_rgba(30,50,120,0.25)]" aria-hidden>
          {/* тень на снегу */}
          <ellipse cx="46" cy="124" rx="30" ry="4" fill="rgba(40,60,130,0.18)" />
          {/* руки-веточки */}
          <path ref={armL} d="M30 74 12 62m6 4-6-10" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* покачивание при наведении — на обёртке: CSS transform-origin на самом пути сдвигал бы и поворот из атрибута, и веточка улетала за край */}
          <g className="origin-[62px_74px] group-hover:animate-[sway_0.6s_ease-in-out_3]">
            <path ref={armR} d="M62 74 80 62m-6 4 6-10" stroke="#6b4423" strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
          {/* тело */}
          <circle cx="46" cy="100" r="24" fill="#ffffff" stroke="#d6e2fa" strokeWidth="2" />
          <circle cx="46" cy="69" r="18" fill="#ffffff" stroke="#d6e2fa" strokeWidth="2" />
          <circle cx="46" cy="64" r="1" fill="#2b2b2b" />
          <circle cx="46" cy="74" r="2.2" fill="#2b2b2b" />
          <circle cx="46" cy="96" r="2.4" fill="#2b2b2b" />
          <circle cx="46" cy="106" r="2.4" fill="#2b2b2b" />
          {/* голова */}
          <circle cx="46" cy="34" r="16" fill="#ffffff" stroke="#d6e2fa" strokeWidth="2" />
          <circle cx="36" cy="38" r="3" fill="#ffc2cf" opacity="0.8" />
          <circle cx="56" cy="38" r="3" fill="#ffc2cf" opacity="0.8" />
          <g ref={eyes}>
            <circle cx="40" cy={EYE.y} r={EYE.white} fill="#ffffff" />
            <circle cx="52" cy={EYE.y} r={EYE.white} fill="#ffffff" />
            <g ref={pupils}>
              <circle cx="40" cy={EYE.y} r={EYE.pupil} fill="#1f1f1f" />
              <circle cx="52" cy={EYE.y} r={EYE.pupil} fill="#1f1f1f" />
            </g>
          </g>
          {/* нос-морковка */}
          <path d="M46 35.5 60 38.5 46 40z" fill="#ff8a3d" />
          <g ref={smile}>
            <circle cx="39" cy="43" r="1.1" fill="#2b2b2b" />
            <circle cx="42.5" cy="45" r="1.1" fill="#2b2b2b" />
            <circle cx="46.5" cy="45.6" r="1.1" fill="#2b2b2b" />
            <circle cx="50.5" cy="45" r="1.1" fill="#2b2b2b" />
            <circle cx="54" cy="43" r="1.1" fill="#2b2b2b" />
          </g>
          <ellipse ref={oh} cx="46.5" cy="45" rx="2.6" ry="3.2" fill="#2b2b2b" style={{ display: "none" }} />
          {/* шарф */}
          <path d="M30 50c10 5 22 5 32 0l1 6c-11 5-23 5-34 0z" fill="#ff4d6d" />
          <path ref={scarf} d="M54 54l4 18-7 1-2-17z" fill="#e5383b" />
          {/* вязаная шапка с помпоном */}
          <g ref={hat}>
            <path d="M31 25c0-11 7-18 15-18s15 7 15 18z" fill="#334cdb" />
            <rect x="29" y="22" width="34" height="7" rx="3.5" fill="#ffffff" />
            <circle cx="46" cy="6" r="5" fill="#ffffff" />
          </g>
        </svg>
      </div>
      <button
        type="button"
        onClick={() => setSnowman(false)}
        aria-label={s.hide}
        title={s.hide}
        className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-white/90 text-coal opacity-0 shadow-md transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-70"
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  );
}
