import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { absoluteUrl, languageAlternates, localizedPath, PUBLIC_PATHS } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(localizedPath(locale, path)),
      changeFrequency: path === "/menu" ? ("daily" as const) : ("weekly" as const),
      priority: path === "/" ? 1 : 0.8,
      alternates: { languages: languageAlternates(path, absoluteUrl) },
    })),
  );
}
