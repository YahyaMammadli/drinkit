"use client";

import { CakeSliceIcon, ClockIcon, LayersIcon, LightbulbIcon, SnowflakeIcon, SmileIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Empty, PageHead, Skeleton, Toggle } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { apiError, http } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useSeason } from "@/stores/season";

type View = {
  settings: { winterMode: boolean };
  winterCategories: { id: string; name: string; isHidden: boolean; productCount: number }[];
};

/** Мини-превью зимней темы: ночное небо, снег, сугроб и снеговик. */
function WinterPreview({ on }: { on: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative h-44 overflow-hidden rounded-[20px] transition-[filter,opacity] duration-500 sm:h-full sm:min-h-52",
        "bg-[linear-gradient(160deg,#0d1650_0%,#1f2f9c_50%,#334cdb_100%)]",
        !on && "opacity-60 grayscale",
      )}
    >
      {Array.from({ length: 22 }, (_, i) => (
        <span
          key={i}
          className={cn("absolute rounded-full bg-white", on && "animate-twinkle")}
          style={{ left: `${(i * 41) % 100}%`, top: `${(i * 29) % 80}%`, width: 2 + (i % 3) * 2, height: 2 + (i % 3) * 2, animationDelay: `${(i % 5) * 0.4}s` }}
        />
      ))}
      <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-12 w-full">
        <path d="M0 30c30-14 60-14 90-2s70 12 110-6v38H0z" fill="#ffffff" />
      </svg>
      <svg viewBox="0 0 92 128" className={cn("absolute bottom-3 left-[14%] h-24", on && "animate-float")}>
        <circle cx="46" cy="100" r="24" fill="#fff" />
        <circle cx="46" cy="69" r="18" fill="#fff" />
        <circle cx="46" cy="34" r="16" fill="#fff" />
        <circle cx="40" cy="31" r="2.3" fill="#1f1f1f" />
        <circle cx="52" cy="31" r="2.3" fill="#1f1f1f" />
        <path d="M46 35.5 60 38.5 46 40z" fill="#ff8a3d" />
        <path d="M30 50c10 5 22 5 32 0l1 6c-11 5-23 5-34 0z" fill="#ff4d6d" />
        <path d="M31 25c0-11 7-18 15-18s15 7 15 18z" fill="#334cdb" />
        <rect x="29" y="22" width="34" height="7" rx="3.5" fill="#fff" />
        <circle cx="46" cy="6" r="5" fill="#fff" />
      </svg>
      <SnowflakeIcon className={cn("absolute top-5 right-6 size-14 text-white/80", on && "animate-[spin_14s_linear_infinite]")} />
    </div>
  );
}

export function DesignAdmin() {
  const { d, t, href } = useI18n();
  const g = d.admin.design;
  const setWinter = useSeason((s) => s.setWinter);
  const [view, setView] = useState<View | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    http
      .get<View>("/admin/site")
      .then(({ data }) => alive && setView(data))
      .catch((e) => toast.error(apiError(e, d.errors.NETWORK).message));
    return () => {
      alive = false;
    };
  }, [d.errors.NETWORK]);

  async function toggle(winterMode: boolean) {
    setSaving(true);
    try {
      const { data } = await http.put<View>("/admin/site", { winterMode });
      setView(data);
      // сразу показываем результат и в самой админке
      setWinter(data.settings.winterMode);
      toast.success(data.settings.winterMode ? g.enabled : g.disabled);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    } finally {
      setSaving(false);
    }
  }

  const on = view?.settings.winterMode ?? false;
  const features = [
    { icon: SnowflakeIcon, text: g.features.snow },
    { icon: SmileIcon, text: g.features.snowman },
    { icon: ClockIcon, text: g.features.countdown },
    { icon: CakeSliceIcon, text: g.features.menu },
    { icon: LightbulbIcon, text: g.features.garland },
  ];

  return (
    <>
      <PageHead title={g.title} subtitle={g.subtitle} />
      {!view ? (
        <Skeleton className="h-72" />
      ) : (
        <>
          <section className="grid gap-5 rounded-[24px] bg-card p-5 sm:grid-cols-[280px_1fr] sm:p-6">
            <WinterPreview on={on} />
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-[-0.5px]">
                    <SnowflakeIcon className="size-6 text-primary" /> {g.winterTitle}
                  </h2>
                  <span
                    className={cn(
                      "mt-2 inline-block rounded-full px-3 py-1 text-xs font-extrabold",
                      on ? "bg-success-soft text-success" : "bg-mist text-muted-foreground",
                    )}
                  >
                    {on ? g.on : g.off}
                  </span>
                </div>
                <Toggle checked={on} disabled={saving} onCheckedChange={toggle} aria-label={g.winterTitle} className="mt-1 scale-125" />
              </div>
              <p className="text-sm text-muted-foreground">{g.winterText}</p>
              <div>
                <p className="mb-2 text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{g.includes}</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {features.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-start gap-2.5 rounded-[14px] bg-mist px-3 py-2.5 text-sm">
                      <Icon className="mt-0.5 size-4 shrink-0 text-primary" /> {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-[24px] bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{g.categoriesTitle}</h2>
                <p className="text-sm text-muted-foreground">{g.categoriesText}</p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href={href("/admin/categories")}>
                  <LayersIcon /> {g.openCategories}
                </Link>
              </Button>
            </div>
            {view.winterCategories.length === 0 ? (
              <Empty>{g.categoriesNone}</Empty>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {view.winterCategories.map((c) => (
                  <li key={c.id} className={cn("flex items-center gap-2 rounded-full bg-ice px-4 py-2 text-sm font-semibold", c.isHidden && "opacity-55")}>
                    <SnowflakeIcon className="size-3.5 text-primary" />
                    {c.name}
                    <span className="text-xs font-normal text-muted-foreground">{t(g.products, { count: c.productCount })}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
