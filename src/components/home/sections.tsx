import { ArrowRightIcon, ArrowUpRightIcon, ClockIcon, MapPinIcon, PlusIcon, SnowflakeIcon } from "lucide-react";
import Link from "next/link";
import { SnowCap } from "@/components/winter/snow-cap";
import { WinterSky } from "@/components/winter/winter-sky";
import { getI18n } from "@/i18n/server";
import type { PublicShop } from "@/lib/menu/types";
import { PHOTOS } from "@/lib/site/photos";
import { cn } from "@/lib/utils";
import { DisplayTitle, Photo, SectionHead, SectionLabel, WRAP } from "./editorial";
import { Reveal } from "./reveal";

export async function Marquee() {
  const { d } = await getI18n();
  const words = d.home.editorial.marquee;
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {words.map((w) => (
        <li key={w} className="flex items-center gap-8 pr-8 text-[clamp(1.75rem,3.4vw,3rem)] font-extrabold tracking-[-0.04em] whitespace-nowrap">
          {w}
          <span aria-hidden className="size-3 rounded-full bg-lime winter:hidden" />
          <SnowflakeIcon aria-hidden className="hidden size-7 text-gold winter:block" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="grain overflow-hidden bg-primary py-6 text-white winter:bg-night">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export async function About() {
  const { d } = await getI18n();
  const a = d.home.editorial.about;
  const q = d.home.quality;
  return (
    <section id="about" className={`${WRAP} scroll-mt-20 py-24 md:py-36`}>
      <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <Reveal className="relative">
          <SectionLabel index={1} label={a.label} />
          <DisplayTitle className="mt-6">{a.title}</DisplayTitle>
          <div className="relative mt-14 hidden h-[520px] lg:block">
            <Photo src={PHOTOS.barista} alt={a.photoBarista} sizes="30vw" parallax className="absolute top-0 left-0 h-[440px] w-[62%] rounded-[4px]" />
            <Photo src={PHOTOS.beans} alt={a.photoBeans} sizes="22vw" className="absolute right-0 bottom-0 h-[300px] w-[46%] rounded-[4px] ring-[10px] ring-background" />
          </div>
        </Reveal>
        <div className="flex flex-col justify-end">
          <Reveal>
            <p className="text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.18] font-semibold tracking-[-0.03em] text-balance">
              {d.home.intro.lead} <span className="bg-lime px-1.5 text-coal box-decoration-clone winter:bg-gold">{d.home.intro.accent}</span>
            </p>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground">{a.text}</p>
            <p className="mt-6 text-sm font-bold tracking-[0.12em] uppercase">— {a.sign}</p>
          </Reveal>
          <Photo src={PHOTOS.barista} alt={a.photoBarista} sizes="100vw" className="mt-12 aspect-[4/5] rounded-[4px] lg:hidden" />
          <ol className="mt-14 border-t border-line">
            {q.cards.map((card, i) => (
              <Reveal key={card.title} delay={i * 100}>
                <li className="group grid grid-cols-[3rem_1fr] gap-x-4 border-b border-line py-7 md:grid-cols-[4rem_1fr_1.3fr] md:gap-x-8">
                  <span className="text-sm font-bold text-primary tabular-nums winter:text-berry">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="text-xl font-extrabold tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-2 md:text-2xl">{card.title}</h3>
                  <p className="col-start-2 mt-2 text-muted-foreground md:col-start-3 md:mt-0">{card.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export async function Experience() {
  const { d } = await getI18n();
  const x = d.home.editorial.experience;
  return (
    <section className="relative isolate overflow-hidden bg-coal text-white">
      <Photo src={PHOTOS.room} alt={x.photo} sizes="100vw" parallax className="absolute inset-0 -z-10 bg-coal winter:hidden" imgClassName="opacity-60" />
      <Photo src={PHOTOS.winterRoom} alt={d.home.editorial.winterRoom} sizes="100vw" parallax className="absolute inset-0 -z-10 hidden bg-night winter:block" imgClassName="opacity-55" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(17,17,17,0.92)_0%,rgba(17,17,17,0.25)_60%)] winter:bg-[linear-gradient(0deg,rgba(13,22,80,0.95)_0%,rgba(13,22,80,0.3)_60%)]" />
      <div className={`${WRAP} flex min-h-[90svh] flex-col justify-end py-20 md:py-28`}>
        <Reveal className="max-w-4xl">
          <SectionLabel index={5} label={x.label} className="text-white" />
          <DisplayTitle className="mt-6">{x.title}</DisplayTitle>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/75">{x.text}</p>
        </Reveal>
        <ol className="mt-16 grid border-t border-white/20 md:grid-cols-3">
          {x.moments.map((m, i) => (
            <Reveal key={m.time} delay={i * 120}>
              <li className="border-b border-white/20 py-7 md:border-r md:border-b-0 md:px-8 md:first:pl-0 md:last:border-r-0">
                <span className="font-mono text-sm text-lime winter:text-gold">{m.time}</span>
                <h3 className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">{m.title}</h3>
                <p className="mt-2 text-white/70">{m.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

const MOSAIC = [
  "md:col-span-7 md:row-span-2 aspect-[4/5] md:aspect-auto",
  "md:col-span-5 aspect-[4/3] md:aspect-auto",
  "md:col-span-5 aspect-[4/3] md:aspect-auto",
  "md:col-span-4 aspect-square md:aspect-auto",
  "md:col-span-4 aspect-square md:aspect-auto",
  "md:col-span-4 aspect-square md:aspect-auto",
];

export async function Gallery() {
  const { d } = await getI18n();
  const g = d.home.editorial.gallery;
  return (
    <section id="gallery" className={`${WRAP} scroll-mt-20 py-24 md:py-36`}>
      <SectionHead index={6} label={g.label} title={g.title} />
      <div className="mt-14 grid grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-12 md:gap-4 lg:auto-rows-[300px]">
        {PHOTOS.gallery.map((src, i) => (
          <Reveal key={src} delay={(i % 3) * 90} className={cn("col-span-2 sm:col-span-1", MOSAIC[i])}>
            <figure className="group relative size-full min-h-56 overflow-hidden rounded-[4px]">
              <Photo src={src} alt={g.items[i]} sizes="(min-width: 768px) 40vw, 100vw" className="absolute inset-0" imgClassName="group-hover:scale-[1.06]" />
              <SnowCap seasonal className="h-5" />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-[linear-gradient(0deg,rgba(17,17,17,0.75),transparent)] px-5 pt-14 pb-4 text-sm font-semibold text-white opacity-0 transition-opacity duration-500 group-hover:opacity-100 max-md:opacity-100">
                <span><span className="mr-2 text-lime tabular-nums winter:text-gold">{String(i + 1).padStart(2, "0")}</span>{g.items[i]}</span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export async function Visit({ shops }: { shops: PublicShop[] }) {
  const { d } = await getI18n();
  const v = d.home.editorial.visit;
  const s = d.home.shops;
  return (
    <section id="visit" className={`${WRAP} scroll-mt-20 py-24 md:py-36`}>
      <SectionHead index={7} label={v.label} title={v.title}>{v.text}</SectionHead>
      {shops.length === 0 ? (
        <p className="mt-14 border-t border-line pt-8 text-lg text-muted-foreground">{v.empty}</p>
      ) : (
        <ul className="mt-14 border-t border-line">
          {shops.map((shop, i) => (
            <Reveal key={shop.id} delay={i * 90}>
              <li className="group relative grid gap-4 border-b border-line py-8 md:grid-cols-[4rem_1.2fr_1fr_1fr_auto] md:items-center md:gap-8">
                <span className="text-sm font-bold text-primary tabular-nums winter:text-berry">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-[-0.03em] md:text-3xl">{shop.name}</h3>
                  <span className={cn("mt-3 inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em] uppercase", shop.acceptsOrders ? "text-success" : "text-peach-ink")}>
                    <span className={cn("size-2 rounded-full", shop.acceptsOrders ? "animate-pulse bg-success" : "bg-orange")} />
                    {shop.acceptsOrders ? s.open : s.closed}
                  </span>
                </div>
                <p className="flex items-start gap-2 text-muted-foreground"><MapPinIcon className="mt-1 size-4 shrink-0" aria-hidden />{shop.address}</p>
                <p className="flex items-center gap-2 text-muted-foreground"><ClockIcon className="size-4 shrink-0" aria-hidden /><span className="sr-only">{v.hours}: </span>{shop.openingHours}</p>
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`} target="_blank" rel="noreferrer"
                  className="inline-flex h-12 items-center gap-2 justify-self-start rounded-full px-5 font-bold ring-1 ring-line transition-colors hover:bg-primary hover:text-white hover:ring-primary">
                  {v.route} <ArrowUpRightIcon className="size-4 transition-transform duration-300 group-hover:rotate-45" aria-hidden />
                </a>
              </li>
            </Reveal>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function Faq() {
  const { d } = await getI18n();
  const f = d.home.faq;
  return (
    <section className={`${WRAP} grid gap-12 py-24 md:py-32 lg:grid-cols-[1fr_1.5fr] lg:gap-20`}>
      <div>
        <SectionLabel index={8} label={d.home.editorial.faq.label} />
        <DisplayTitle className="mt-6 lg:sticky lg:top-28">{f.title}</DisplayTitle>
      </div>
      <div className="border-t border-line">
        {f.items.map((item) => (
          <details key={item.q} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-7 text-xl font-bold tracking-[-0.02em] md:text-2xl [&::-webkit-details-marker]:hidden">
              {item.q}
              <span className="grid size-11 shrink-0 place-items-center rounded-full ring-1 ring-line transition-all duration-300 group-open:rotate-45 group-open:bg-primary group-open:text-white group-open:ring-primary">
                <PlusIcon className="size-4" aria-hidden />
              </span>
            </summary>
            <p className="max-w-2xl pr-16 pb-8 text-lg leading-relaxed text-muted-foreground">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export async function FinalCta() {
  const { d, href } = await getI18n();
  const c = d.home.editorial.cta;
  return (
    <section className={`${WRAP} pb-24 md:pb-32`}>
      <div className="grain relative overflow-hidden rounded-[6px] bg-primary px-6 py-20 text-white md:px-16 md:py-28">
        <WinterSky />
        <span aria-hidden className="absolute -top-40 -right-40 size-[520px] rounded-full border border-white/15" />
        <span aria-hidden className="absolute -top-20 -right-20 size-[320px] rounded-full border border-white/15" />
        <Reveal className="relative">
          <p className="text-[clamp(2.75rem,7vw,7rem)] leading-[0.92] font-extrabold tracking-[-0.055em] text-balance">
            {c.title} <span className="text-lime winter:text-gold">{c.accent}</span>
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href={href("/menu")}
              className="group inline-flex h-14 items-center gap-3 rounded-full bg-white pr-2 pl-8 font-bold text-primary transition-colors hover:bg-lime hover:text-coal">
              {d.common.openMenu}
              <span className="grid size-10 place-items-center rounded-full bg-primary text-white transition-transform duration-500 group-hover:rotate-[-45deg]">
                <ArrowRightIcon className="size-4" aria-hidden />
              </span>
            </Link>
            <a href="#builder" className="link-sweep py-1 font-bold">{c.secondary}</a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
