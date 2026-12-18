import { afterEach, describe, expect, it, vi } from "vitest";
import { siteVerification } from "@/lib/seo";

describe("siteVerification", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("без токенов ничего не выводит", () => {
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", "");
    vi.stubEnv("YANDEX_VERIFICATION", "");
    vi.stubEnv("BING_SITE_VERIFICATION", "");
    expect(siteVerification()).toEqual({ google: undefined, yandex: undefined, other: undefined });
  });

  it("берёт токены из окружения", () => {
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", "g-token");
    vi.stubEnv("YANDEX_VERIFICATION", "y-token");
    vi.stubEnv("BING_SITE_VERIFICATION", "b-token");
    expect(siteVerification()).toEqual({ google: "g-token", yandex: "y-token", other: { "msvalidate.01": "b-token" } });
  });
});
