"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";

/** Ширина боковой панели админки (px). Уже порога «snap» панель схлопывается до иконок. */
export const SIDEBAR = { default: 240, min: 200, max: 380, collapsed: 76, snap: 150 } as const;
const KEY = "drinkit-admin-sidebar";
const STEP = 16;

/** Во что превращается ширина, до которой дотянули: узкая — в иконки, остальное — в пределы min…max. */
export function fitWidth(raw: number) {
  if (raw < SIDEBAR.snap) return SIDEBAR.collapsed;
  return Math.min(SIDEBAR.max, Math.max(SIDEBAR.min, Math.round(raw)));
}

// Сохранённая ширина в localStorage; на сервере и до гидрации — ширина по умолчанию
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function readSaved() {
  const saved = Number(localStorage.getItem(KEY));
  return saved ? fitWidth(saved) : SIDEBAR.default;
}

/** Текущая ширина панели: во время перетаскивания — живая, потом — сохранённая. */
export function useSidebarWidth() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => SIDEBAR.default);
  const [dragging, setDragging] = useState<number | null>(null);
  const commit = (w: number) => {
    setDragging(null);
    localStorage.setItem(KEY, String(w));
    listeners.forEach((l) => l());
  };
  return { width: dragging ?? saved, setDragging, commit };
}

/**
 * Ручка у правого края панели (только на широких экранах): тянуть мышью или стрелками с клавиатуры,
 * двойной клик — вернуть ширину по умолчанию.
 */
export function ResizeHandle({ width, label, onDrag, onCommit }: { width: number; label: string; onDrag: (w: number) => void; onCommit: (w: number) => void }) {
  const start = useRef<{ x: number; w: number } | null>(null);
  const widthAt = (e: PointerEvent) => fitWidth(start.current!.w + e.clientX - start.current!.x);
  const setBodyDragging = (on: boolean) => {
    document.body.style.userSelect = on ? "none" : "";
    document.body.style.cursor = on ? "col-resize" : "";
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, w: width };
    setBodyDragging(true);
  };
  const move = (e: PointerEvent) => start.current && onDrag(widthAt(e));
  const up = (e: PointerEvent) => {
    if (!start.current) return;
    const w = widthAt(e);
    start.current = null;
    setBodyDragging(false);
    onCommit(w);
  };
  const key = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? STEP : e.key === "ArrowLeft" ? -STEP : 0;
    if (!step) return;
    e.preventDefault();
    if (width === SIDEBAR.collapsed) onCommit(step > 0 ? SIDEBAR.min : width);
    else if (width <= SIDEBAR.min && step < 0) onCommit(SIDEBAR.collapsed);
    else onCommit(fitWidth(width + step));
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      title={label}
      aria-valuenow={width}
      aria-valuemin={SIDEBAR.collapsed}
      aria-valuemax={SIDEBAR.max}
      tabIndex={0}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={() => onCommit(SIDEBAR.default)}
      onKeyDown={key}
      className="group absolute inset-y-0 -right-1.5 z-20 hidden w-3 cursor-col-resize touch-none outline-none lg:block"
    >
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100" />
    </div>
  );
}
