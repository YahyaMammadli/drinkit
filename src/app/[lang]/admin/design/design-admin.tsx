"use client";

import { CakeSliceIcon, ClockIcon, LayersIcon, LayoutDashboardIcon, LightbulbIcon, PartyPopperIcon, SnowflakeIcon, SmileIcon, type LucideIcon } from "lucide-react";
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
  settings: { winterMode: boolean; adminWinterMode: boolean };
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

/** Мини-превью зимней админки: тёмная панель с гирляндой, снег и праздничная плашка. */
function AdminPreview({ on }: { on: boolean }) {
  const bulbs = ["#ff4d6d", "#ffd166", "#5be38a", "#6fd0ff"];
  return (
    <div
      aria-hidden
      className={cn(
        "relative flex h-44 overflow-hidden rounded-[20px] bg-background ring-1 ring-border transition-[filter,opacity] duration-500 sm:h-full sm:min-h-52",
        !on && "opacity-60 grayscale",
      )}
    >
      <div className="relative w-[34%] bg-[linear-gradient(180deg,#0d1650,#151b3a_45%,#222222)] p-2.5 pt-6">
        <div className="absolute inset-x-0 top-1 flex justify-around">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={cn("size-2 rounded-full", on && "animate-twinkle")} style={{ background: bulbs[i % 4], animationDelay: `${i * 0.3}s` }} />
          ))}
        </div>
        {[70, 55, 62, 48].map((w, i) => (
          <div key={i} className={cn("mb-1.5 h-2.5 rounded-full", i === 0 ? "bg-primary" : "bg-white/20")} style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2.5">
        <div className="flex items-center gap-1.5 rounded-[10px] bg-[linear-gradient(120deg,#0d1650,#334cdb)] px-2.5 py-2 text-[10px] font-bold text-white">
          <SnowflakeIcon className="size-3" /> <span className="h-1.5 w-16 rounded-full bg-white/60" />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => <div key={i} className="h-8 rounded-[8px] bg-card" />)}
        </div>
        <div className="flex flex-1 items-end gap-1 rounded-[8px] bg-card p-1.5">
          {[40, 65, 50, 80, 60, 90, 70].map((h, i) => <span key={i} className="flex-1 rounded-t-[3px] bg-primary/70" style={{ height: `${h}%` }} />)}
        </div>
      </div>
      {on && Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="absolute size-1 animate-twinkle rounded-full bg-white shadow-[0_0_2px_#9db0ff]" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 90}%`, animationDelay: `${(i % 4) * 0.5}s` }} />
      ))}
    </div>
  );
}

/** Карточка одного переключателя: превью, статус, описание и что включается. */
function ThemeCard({
  title,
  text,
  on,
  saving,
  preview,
  features,
  onToggle,
}: {
  title: string;
  text: string;
  on: boolean;
  saving: boolean;
  preview: React.ReactNode;
  features: { icon: LucideIcon; text: string }[];
  onToggle: (v: boolean) => void;
}) {
  const { d } = useI18n();
  const g = d.admin.design;
  return (
    <section className="grid gap-5 rounded-[24px] bg-card p-5 sm:grid-cols-[280px_1fr] sm:p-6">
      {preview}
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-[-0.5px]">
              <SnowflakeIcon className="size-6 text-primary" /> {title}
            </h2>
            <span className={cn("mt-2 inline-block rounded-full px-3 py-1 text-xs font-extrabold", on ? "bg-success-soft text-success" : "bg-mist text-muted-foreground")}>
              {on ? g.on : g.off}
            </span>
          </div>
          <Toggle checked={on} disabled={saving} onCheckedChange={onToggle} aria-label={title} className="mt-1 scale-125" />
        </div>
        <p className="text-sm text-muted-foreground">{text}</p>
        <div>
          <p className="mb-2 text-xs font-bold tracking-[0.4px] text-muted-foreground uppercase">{g.includes}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {features.map(({ icon: Icon, text: f }) => (
              <li key={f} className="flex items-start gap-2.5 rounded-[14px] bg-mist px-3 py-2.5 text-sm">
                <Icon className="mt-0.5 size-4 shrink-0 text-primary" /> {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function DesignAdmin() {
  const { d, t, href } = useI18n();
  const g = d.admin.design;
  const setModes = useSeason((s) => s.setModes);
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

  async function toggle(key: keyof View["settings"], value: boolean) {
    setSaving(true);
    try {
      const { data } = await http.put<View>("/admin/site", { [key]: value });
      setView(data);
      // сразу применяем: тему админки видно здесь же, тему сайта — при переходе на сайт
      setModes({ site: data.settings.winterMode, admin: data.settings.adminWinterMode });
      if (key === "winterMode") toast.success(value ? g.enabled : g.disabled);
      else toast.success(value ? g.adminEnabled : g.adminDisabled);
    } catch (e) {
      toast.error(apiError(e, d.errors.NETWORK).message);
    } finally {
      setSaving(false);
    }
  }

  const adminFeatures = [
    { icon: SnowflakeIcon, text: g.adminFeatures.snow },
    { icon: LightbulbIcon, text: g.adminFeatures.garland },
    { icon: LayoutDashboardIcon, text: g.adminFeatures.sidebar },
    { icon: PartyPopperIcon, text: g.adminFeatures.banner },
  ];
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
          <ThemeCard
            title={g.winterTitle}
            text={g.winterText}
            on={view.settings.winterMode}
            saving={saving}
            preview={<WinterPreview on={view.settings.winterMode} />}
            features={features}
            onToggle={(v) => toggle("winterMode", v)}
          />
          <ThemeCard
            title={g.adminTitle}
            text={g.adminText}
            on={view.settings.adminWinterMode}
            saving={saving}
            preview={<AdminPreview on={view.settings.adminWinterMode} />}
            features={adminFeatures}
            onToggle={(v) => toggle("adminWinterMode", v)}
          />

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
