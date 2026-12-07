"use client";

/**
 * Скрипт в <head>, который ставит тему до первой отрисовки.
 * Нужен только в HTML с сервера. Когда корневой layout рисуется заново на клиенте (смена языка),
 * тема уже применена — отдаём неисполняемый тип, иначе React ругается на <script> в компоненте.
 */
export function HeadInitScript({ code }: { code: string }) {
  return (
    <script
      type={typeof window === "undefined" ? undefined : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
