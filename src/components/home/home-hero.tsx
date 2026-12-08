import { ArrowDownIcon, ArrowRightIcon, CoffeeIcon } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { PHOTOS } from "@/lib/site/photos";
import { Photo, RoundBadge, WRAP } from "./editorial";

export async function HomeHero() {
  const { d, href } = await getI18n();
  const h = d.home;
  const e = h.editorial.hero;
  return (
    <section className="relative isolate overflow-hidden winter:hidden lg:bg-background">
      <Photo src={PHOTOS.hero} alt={e.photo} sizes="(min-width: 1024px) 50vw, 100vw" preload
        className="absolute inset-0 -z-10 lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[48%]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(17,17,17,0.15)_0%,rgba(17,17,17,0.82)_78%)] lg:hidden" />

      <div className={`${WRAP} grid min-h-[calc(100svh-72px)] content-end pt-24 pb-10 text-white lg:grid-cols-[52%_1fr] lg:content-stretch lg:pt-0 lg:pb-0 lg:text-ink`}>
        <div className="flex flex-col justify-between lg:py-14 lg:pr-14">
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase opacity-80 animate-in fade-in-0 duration-700">
            {e.kicker}
          </p>
          <div className="mt-10 lg:mt-0">
            <h1 className="animate-in fade-in-0 slide-in-from-bottom-6 duration-1000 fill-mode-backwards">
              <span className="block text-xl font-semibold tracking-[-0.02em] md:text-2xl">
                {h.hey} <span className="text-lime lg:text-primary">drinkit</span> —
              </span>
              <span className="mt-3 block text-[clamp(3rem,7.4vw,7.75rem)] leading-[0.9] font-extrabold tracking-[-0.055em] text-balance">
                {h.ritual}
              </span>
            </h1>
            <p className="mt-8 max-w-md text-lg leading-relaxed opacity-85 animate-in fade-in-0 duration-1000 fill-mode-backwards [animation-delay:250ms]">
              {h.heroText}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 animate-in fade-in-0 duration-1000 fill-mode-backwards [animation-delay:400ms]">
              <Link href={href("/menu")}
                className="group inline-flex h-14 items-center gap-3 rounded-full bg-primary pr-2 pl-8 font-bold text-white shadow-primary transition-colors hover:bg-primary-dark">
                {d.common.openMenu}
                <span className="grid size-10 place-items-center rounded-full bg-white text-primary transition-transform duration-500 group-hover:rotate-[-45deg]">
                  <ArrowRightIcon className="size-4" aria-hidden />
                </span>
              </Link>
              <a href="#how" className="link-sweep py-1 font-bold">{h.howLink}</a>
            </div>
          </div>
          <a href="#about" className="mt-14 hidden items-center gap-3 text-sm font-semibold opacity-70 transition-opacity hover:opacity-100 lg:inline-flex">
            <span className="grid size-10 place-items-center rounded-full ring-1 ring-current"><ArrowDownIcon className="size-4 animate-bounce" aria-hidden /></span>
            {e.scroll}
          </a>
        </div>
        <div className="relative hidden lg:block">
          <RoundBadge text={e.badge} className="absolute top-1/2 -left-20 bg-lime text-coal shadow-[0_24px_60px_rgba(0,0,0,0.25)]">
            <CoffeeIcon className="size-9" aria-hidden />
          </RoundBadge>
        </div>
      </div>
    </section>
  );
}
