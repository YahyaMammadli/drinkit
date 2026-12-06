import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { slugify } from "@/lib/admin/menu";
import { TRANSITIONS } from "@/lib/admin/orders";
import { canToggleMenu, enabledMenus, MENU_DEFAULTS, MENU_KINDS } from "@/lib/menu/kinds";

describe("slugify", () => {
  it.each([
    ["Зимнее меню", "zimnee-menyu"],
    ["Не кофе", "ne-kofe"],
    ["Şirniyyat və çay", "sirniyyat-ve-cay"],
    ["  Hot   Drinks!! ", "hot-drinks"],
    ["???", "category"],
  ])("%s → %s", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});

describe("переходы статусов заказа", () => {
  it("только вперёд по цепочке или отмена", () => {
    expect(TRANSITIONS).toEqual({
      NEW: ["PREPARING", "CANCELLED"],
      PREPARING: ["READY", "CANCELLED"],
      READY: ["COMPLETED", "CANCELLED"],
      COMPLETED: [],
      CANCELLED: [],
    });
  });
});

describe("загрузка фото", () => {
  let dir: string;
  let uploads: typeof import("@/lib/admin/uploads");
  const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "drinkit-uploads-"));
    vi.stubEnv("UPLOAD_DIR", dir); // UPLOAD_DIR читается при импорте модуля
    uploads = await import("@/lib/admin/uploads");
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it("PNG сохраняется под случайным именем и читается обратно", async () => {
    const url = await uploads.saveUpload(new File([PNG], "photo.jpg", { type: "image/jpeg" }));
    expect(url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.png$/); // тип — по содержимому, а не по имени
    const read = await uploads.readUpload(url.split("/").pop()!);
    expect(read?.mime).toBe("image/png");
    expect(read?.data.equals(PNG)).toBe(true);
  });

  it("не картинка — UPLOAD_TYPE", async () => {
    await expect(uploads.saveUpload(new File(["<svg onload=alert(1)>"], "x.png"))).rejects.toMatchObject({ code: "UPLOAD_TYPE", status: 415 });
  });

  it("больше 3 МБ — UPLOAD_TOO_LARGE", async () => {
    const big = new File([PNG, Buffer.alloc(uploads.MAX_UPLOAD_BYTES)], "big.png");
    await expect(uploads.saveUpload(big)).rejects.toMatchObject({ code: "UPLOAD_TOO_LARGE", status: 413 });
  });

  it("чужие имена и пути не читаются", async () => {
    expect(await uploads.readUpload("../.env")).toBeNull();
    expect(await uploads.readUpload("photo.png")).toBeNull();
  });
});

describe("права на меню", () => {
  it("постоянное отключает только суперадмин, остальные — любой админ", () => {
    for (const kind of MENU_KINDS) {
      expect(canToggleMenu("SUPERADMIN", kind)).toBe(true);
      expect(canToggleMenu("ADMIN", kind)).toBe(kind !== "PERMANENT");
      expect(canToggleMenu("USER", kind)).toBe(false);
      expect(canToggleMenu(undefined, kind)).toBe(false);
    }
  });
  it("по умолчанию включено только постоянное", () => {
    expect(enabledMenus(MENU_DEFAULTS)).toEqual(["PERMANENT"]);
  });
});
