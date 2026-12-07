import { ClockIcon, CoffeeIcon, EyeIcon, FlaskConicalIcon, MapPinIcon, PlusIcon } from "lucide-react";
import { getI18n } from "@/i18n/server";
import type { PublicShop } from "@/lib/menu/types";
import { cn } from "@/lib/utils";
import { Reveal, SectionTitle } from "./reveal";

/** Крупная фраза о том, зачем нужен drinkit. */
export async function Intro() {
  const { d } = await getI18n();
  return (
    <section className="mx-auto w-full max-w-[1280px] px-6 pt-20 lg:px-16">
      <Reveal>
        <p className="max-w-4xl text-3xl leading-[1.2] font-semibold tracking-[-1px] md:text-[44px]">
          {d.home.intro.lead} <span className="font-extrabold text-primary">{d.home.intro.accent}</span>
        </p>
      </Reveal>
    </section>
  );
}

const QUALITY = [
  { Icon: CoffeeIcon, tint: "bg-ice", span: "md:col-span-2" },
  { Icon: FlaskConicalIcon, tint: "bg-peach", span: "" },
  { Icon: EyeIcon, tint: "bg-lime-soft", span: "md:col-span-3" },
];

/** Подход к качеству: три карточки разной ширины. */
export async function Quality() {
  const { d } = await getI18n();
  const q = d.home.quality;
  return (
    <section className="mx-auto w-full max-w-[1280px] px-6 py-20 lg:px-16">
      <SectionTitle kicker={q.kicker} title={q.title} className="max-w-2xl" />
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {q.cards.map((card, i) => {
          const { Icon, tint, span } = QUALITY[i];
          return (
            <Reveal key={card.title} delay={i * 120} className={cn("group", span)}>
              <article className={cn("flex h-full flex-col gap-6 rounded-[40px] p-8 md:p-10", tint, i === 2 && "md:flex-row md:items-center")}>
                <span className="grid size-16 shrink-0 place-items-center rounded-[22px] bg-card transition-transform duration-500 group-hover:rotate-[-8deg]">
                  <Icon className="size-8 text-primary" aria-hidden />
                </span>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-[-0.5px]">{card.title}</h3>
                  <p className="mt-2 max-w-xl text-muted-foreground">{card.text}</p>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/** Кофейни из базы: адрес, часы работы и принимает ли заказы. */
export async function Shops({ shops }: { shops: PublicShop[] }) {
  const { d } = await getI18n();
  const s = d.home.shops;
  if (shops.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-[1280px] px-6 py-20 lg:px-16">
      <SectionTitle kicker={s.kicker} title={s.title} />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shops.map((shop, i) => (
          <Reveal key={shop.id} delay={i * 90}>
            <article className="flex h-full flex-col rounded-[32px] bg-card p-7 transition-shadow hover:shadow-card">
              <span className={cn("self-start rounded-full px-3 py-1 text-xs font-bold", shop.acceptsOrders ? "bg-success-soft text-success" : "bg-peach text-peach-ink")}>
                {shop.acceptsOrders ? s.open : s.closed}
              </span>
              <h3 className="mt-4 text-xl font-extrabold">{shop.name}</h3>
              <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground"><MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden />{shop.address}</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-muted-foreground"><ClockIcon className="size-4 shrink-0" aria-hidden />{shop.openingHours}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** Частые вопросы: нативные details, работают и без JS. */
export async function Faq() {
  const { d } = await getI18n();
  const f = d.home.faq;
  return (
    <section className="mx-auto grid w-full max-w-[1280px] gap-10 px-6 py-20 md:grid-cols-[1fr_1.6fr] lg:px-16">
      <SectionTitle kicker={f.kicker} title={f.title} />
      <div className="flex flex-col gap-3">
        {f.items.map((item) => (
          <details key={item.q} className="group rounded-[28px] bg-card px-7 py-5 open:shadow-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {item.q}
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-primary transition-transform duration-300 group-open:rotate-45">
                <PlusIcon className="size-4" aria-hidden />
              </span>
            </summary>
            <p className="mt-3 pr-12 text-muted-foreground">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
