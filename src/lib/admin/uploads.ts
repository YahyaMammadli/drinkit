import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { AppError } from "@/lib/auth/errors";

/**
 * Фото позиций. Если задан BLOB_READ_WRITE_TOKEN (Vercel), они уходят в Vercel Blob — диск там временный.
 * Иначе хранятся на диске в UPLOAD_DIR (по умолчанию ./uploads) и отдаются маршрутом /uploads/[file]:
 * файлы, добавленные в public/ после сборки, Next.js не раздаёт.
 */
export const UPLOAD_DIR = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "uploads");
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

const TYPES = {
  jpg: { mime: "image/jpeg", magic: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: { mime: "image/png", magic: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  webp: { mime: "image/webp", magic: (b: Buffer) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
} as const;
type Ext = keyof typeof TYPES;

/** Тип определяем по содержимому, а не по имени или заголовку от клиента. */
function detect(buf: Buffer): Ext | null {
  return (Object.keys(TYPES) as Ext[]).find((ext) => TYPES[ext].magic(buf)) ?? null;
}

export async function saveUpload(file: File) {
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError(413, "UPLOAD_TOO_LARGE");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = detect(buf);
  if (!ext) throw new AppError(415, "UPLOAD_TYPE");
  const name = `${randomUUID()}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`products/${name}`, buf, { access: "public", contentType: TYPES[ext].mime });
    return blob.url;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name), buf);
  return `/uploads/${name}`;
}

/** Только имена, которые выдаёт saveUpload, — никаких путей вида ../ */
const NAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function readUpload(name: string) {
  if (!NAME_RE.test(name)) return null;
  try {
    const data = await readFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name));
    return { data, mime: TYPES[name.split(".").pop() as Ext].mime };
  } catch {
    return null;
  }
}
