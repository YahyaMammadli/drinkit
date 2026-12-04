import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError, type z } from "zod";
import { AppError } from "@/lib/auth/errors";

import type { ApiError } from "./types";
export type { ApiError };

export const json = <T>(data: T, init?: number | ResponseInit) =>
  NextResponse.json(data, typeof init === "number" ? { status: init } : init);

function fieldErrors(err: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] ??= issue.message;
  }
  return fields;
}

/** Обёртка Route Handler: единый формат ошибок { error: { code, message } }. */
export function route<Ctx = unknown>(fn: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      // Служебные исключения Next.js (prerender bailout, redirect, notFound) пробрасываем дальше
      unstable_rethrow(e);
      if (e instanceof AppError) {
        return json<ApiError>({ error: { code: e.code, message: e.message, ...e.details } }, e.status);
      }
      if (e instanceof ZodError) {
        return json<ApiError>(
          { error: { code: "VALIDATION", message: "Проверьте поля формы", fields: fieldErrors(e) } },
          422,
        );
      }
      console.error(e);
      return json<ApiError>({ error: { code: "INTERNAL", message: "Что-то пошло не так" } }, 500);
    }
  };
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError(400, "BAD_JSON", "Некорректное тело запроса");
  }
  return schema.parse(body);
}
