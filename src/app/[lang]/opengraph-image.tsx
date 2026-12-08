import { ImageResponse } from "next/og";
import { hasLocale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionaries";
import { BRAND_COLOR, SITE_NAME } from "@/lib/seo";

export const alt = SITE_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadFont(text: string) {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Onest:wght@800&text=${encodeURIComponent(text)}`).then((r) => r.text());
    const src = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!src) return [];
    const data = await fetch(src).then((r) => r.arrayBuffer());
    return [{ name: "Onest", data, weight: 800 as const, style: "normal" as const }];
  } catch {
    return [];
  }
}

export default async function OpengraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { meta } = dictionaries[hasLocale(lang) ? lang : "ru"];
  const tagline = meta.title.split("—").pop()!.trim();
  const fonts = await loadFont(`${SITE_NAME}${tagline}${meta.description}`);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: BRAND_COLOR, color: "#ffffff", fontFamily: "Onest" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 72, height: 72, borderRadius: 36, background: "#ffffff" }} />
          <div style={{ fontSize: 56, fontWeight: 800 }}>{SITE_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, letterSpacing: -3 }}>{tagline}</div>
          <div style={{ display: "flex", fontSize: 38, color: "#d8f36a" }}>{meta.description}</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
