import { describe, expect, it } from "vitest";
import { format, matchLocale, plural } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionaries";
import { requestLocale } from "@/i18n/request";

/** Все пути к строкам словаря: "auth.login.title" → значение. */
function flatten(obj: unknown, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else for (const [kk, vv] of flatten(v, key)) out.set(kk, vv);
  }
  return out;
}
/** Формы множественного числа зависят от языка (в русском есть few/many) — сравниваем без них. */
const PLURAL_ONLY = /\.(zero|two|few|many)$/;
const keys = (m: Map<string, string>) => [...m.keys()].filter((k) => !PLURAL_ONLY.test(k)).sort();
const params = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("словари", () => {
  const ru = flatten(dictionaries.ru);

  for (const locale of ["en", "az"] as const) {
    const other = flatten(dictionaries[locale]);

    it(`${locale}: те же ключи, что в ru`, () => {
      expect(keys(other)).toEqual(keys(ru));
    });

    it(`${locale}: нет пустых строк`, () => {
      expect([...other].filter(([, v]) => !v.trim()).map(([k]) => k)).toEqual([]);
    });

    it(`${locale}: те же параметры {…}, что в ru`, () => {
      const mismatched = [...ru].filter(([k, v]) => other.has(k) && params(other.get(k)!).join() !== params(v).join());
      expect(mismatched.map(([k]) => k)).toEqual([]);
    });
  }
});

describe("matchLocale", () => {
  it.each([
    [null, "ru"],
    ["", "ru"],
    ["en-US,en;q=0.9", "en"],
    ["de-DE,az;q=0.8,en;q=0.5", "az"],
    ["fr,de", "ru"],
    ["en;q=0.3,az;q=0.9", "az"],
  ])("%s → %s", (header, expected) => {
    expect(matchLocale(header)).toBe(expected);
  });
});

describe("requestLocale", () => {
  const req = (headers: Record<string, string>) => new Request("http://x/api", { headers });

  it("x-locale важнее cookie и Accept-Language", () => {
    expect(requestLocale(req({ "x-locale": "az", cookie: "NEXT_LOCALE=en", "accept-language": "ru" }))).toBe("az");
  });
  it("затем cookie NEXT_LOCALE", () => {
    expect(requestLocale(req({ cookie: "a=1; NEXT_LOCALE=en", "accept-language": "az" }))).toBe("en");
  });
  it("неизвестный x-locale игнорируется", () => {
    expect(requestLocale(req({ "x-locale": "de", "accept-language": "en" }))).toBe("en");
  });
});

describe("format и plural", () => {
  it("подставляет параметры и оставляет неизвестные", () => {
    expect(format("Осталось {n} из {total}", { n: 3 })).toBe("Осталось 3 из {total}");
  });

  it("русские формы множественного числа", () => {
    const forms = { one: "позиция", few: "позиции", many: "позиций", other: "позиции" };
    expect([1, 2, 5, 21, 11].map((n) => plural("ru", n, forms))).toEqual(["позиция", "позиции", "позиций", "позиция", "позиций"]);
  });

  it("английские формы", () => {
    expect([1, 2].map((n) => plural("en", n, { one: "item", other: "items" }))).toEqual(["item", "items"]);
  });
});
