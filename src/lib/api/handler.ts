import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError, type z } from "zod";
import { AppError } from "@/lib/auth/errors";
import { format } from "@/i18n/config";
import { dictionaries, type Dictionary } from "@/i18n/dictionaries";
import { requestLocale } from "@/i18n/request";
import type { LineReason } from "@/lib/menu/line";
import type { ApiError } from "./types";

export type { ApiError };

export const json = <T>(data: T, init?: number | ResponseInit) =>
  NextResponse.json(data, typeof init === "number" ? { status: init } : init);

/** Ключ словаря validation или код ошибки → текст на языке запроса. */
function translateKey(d: Dictionary, key: string) {
  return (d.validation as Record<string, string>)[key] ?? (d.errors as Record<string, string>)[key] ?? key;
}

function errorMessage(d: Dictionary, e: AppError) {
  const params = { ...(e.details ?? {}) } as Record<string, string | number>;
  const line = e.details?.line as LineReason | undefined;
  if (line) params.reason = format(d.line[line.code], line.params);
  return format((d.errors as Record<string, string>)[e.code] ?? d.errors.INTERNAL, params);
}

function fieldErrors(d: Dictionary, err: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    // Свои сообщения схем — ключи словаря; встроенные английские тексты zod заменяем на общее «некорректное значение»
    const msg = translateKey(d, issue.message);
    fields[key] ??= msg === issue.message ? d.validation.invalid : msg;
  }
  return fields;
}

/** Обёртка Route Handler: единый формат ошибок { error: { code, message } } на языке запроса. */
export function route<Ctx = unknown>(fn: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      // Служебные исключения Next.js (prerender bailout, redirect, notFound) пробрасываем дальше
      unstable_rethrow(e);
      const d = dictionaries[requestLocale(req)];
      if (e instanceof AppError) {
        const { line: _line, fields, ...rest } = e.details ?? {};
        void _line;
        const translatedFields = fields
          ? Object.fromEntries(Object.entries(fields as Record<string, string>).map(([k, v]) => [k, translateKey(d, v)]))
          : undefined;
        return json<ApiError>(
          { error: { code: e.code, message: errorMessage(d, e), ...rest, ...(translatedFields && { fields: translatedFields }) } },
          e.status,
        );
      }
      if (e instanceof ZodError) {
        return json<ApiError>({ error: { code: "VALIDATION", message: d.errors.VALIDATION, fields: fieldErrors(d, e) } }, 422);
      }
      console.error(e);
      return json<ApiError>({ error: { code: "INTERNAL", message: d.errors.INTERNAL } }, 500);
    }
  };
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError(400, "BAD_JSON");
  }
  return schema.parse(body);
}
