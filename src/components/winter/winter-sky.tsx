const STARS = Array.from({ length: 18 }, (_, i) => ({ left: (i * 41.3 + 5) % 100, top: (i * 27.7) % 85, size: 1 + ((i * 5) % 3), delay: (i % 6) * 0.5 }));

/**
 * Ночное небо для синих плашек (профиль, статус заказа): градиент, мерцающие звёзды и снежинка.
 * Родителю нужны relative и overflow-hidden, контенту — relative. Видно только в зимней теме.
 */
export function WinterSky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden winter:block">
      <div className="absolute inset-0 bg-[linear-gradient(150deg,#0d1650_0%,#1f2f9c_55%,#334cdb_100%)]" />
      {STARS.map((s, i) => (
        <span
          key={i}
          className="absolute animate-twinkle rounded-full bg-white"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
        />
      ))}
      <svg viewBox="0 0 24 24" className="absolute -right-4 -bottom-6 size-36 animate-[spin_24s_linear_infinite] text-white/12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l2.6-.5L6 7.4M18 16.6l-.6-2.6 2.6-.5M4 13.5l2.6.5-.6 2.6M18 7.4l-.6 2.6 2.6.5" />
      </svg>
    </div>
  );
}
