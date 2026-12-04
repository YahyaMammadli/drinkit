import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

type Props = {
  title: string;
  text: string;
  tag?: string;
  aside?: ReactNode;
  topLink?: ReactNode;
  children: ReactNode;
};

/** Сплит-экран авторизации: синяя панель слева, карточка формы справа (макеты 09–14). */
export function AuthShell({ title, text, tag, aside, topLink, children }: Props) {
  return (
    <div className="flex min-h-screen bg-mist">
      <aside className="relative hidden w-[560px] shrink-0 flex-col overflow-hidden bg-primary px-14 py-12 text-white lg:flex">
        <Logo light />
        <h1 className="mt-24 text-[56px] leading-[1.02] font-extrabold tracking-[-1.5px]">{title}</h1>
        <p className="mt-[18px] max-w-[400px] text-[17px] leading-[1.45] opacity-75">{text}</p>
        {aside}
        <div className="absolute -right-[90px] -bottom-[90px] size-[300px] rounded-full bg-primary-soft" />
        <div className="absolute right-[60px] bottom-[50px] h-40 w-[110px] overflow-hidden rounded-[28px] bg-white">
          <div className="mt-11 h-12 bg-ice" />
        </div>
        {tag && (
          <div className="absolute right-[170px] bottom-[170px] -rotate-[8deg] rounded-full bg-lime px-3.5 py-2 text-[13px] font-extrabold text-ink">
            {tag}
          </div>
        )}
      </aside>

      <main className="relative flex flex-1 items-center justify-center px-4 py-16">
        {topLink && <div className="absolute top-10 right-12 hidden text-sm text-muted lg:block">{topLink}</div>}
        <div className="absolute top-6 left-6 lg:hidden">
          <Logo />
        </div>
        <div className="flex w-full max-w-[460px] flex-col gap-3.5 rounded-[28px] bg-white p-8 shadow-card sm:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}

export function Perks({ items }: { items: [string, string][] }) {
  return (
    <div className="mt-10 flex flex-col gap-3.5">
      {items.map(([icon, label]) => (
        <div key={label} className="flex items-center gap-3.5 text-base font-semibold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">{icon}</span>
          {label}
        </div>
      ))}
    </div>
  );
}

export function Steps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Данные", "Почта", "Готово"];
  return (
    <div className="mt-10 flex gap-2.5">
      {steps.map((s, i) => {
        const n = i + 1;
        const on = n === current;
        return (
          <div key={s} className={`flex items-center gap-2 text-sm font-semibold ${on ? "" : "opacity-60"}`}>
            <b className={`flex size-[26px] items-center justify-center rounded-full text-xs ${on ? "bg-white text-primary" : "bg-white/20"}`}>
              {n < current ? "✓" : n}
            </b>
            {s}
          </div>
        );
      })}
    </div>
  );
}
