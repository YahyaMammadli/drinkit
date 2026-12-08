import type { MetadataRoute } from "next";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionaries";
import { BRAND_COLOR, localizedPath, SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  const { meta } = dictionaries[DEFAULT_LOCALE];
  return {
    name: meta.title,
    short_name: SITE_NAME,
    description: meta.description,
    start_url: localizedPath(DEFAULT_LOCALE, "/"),
    display: "standalone",
    background_color: "#ffffff",
    theme_color: BRAND_COLOR,
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
