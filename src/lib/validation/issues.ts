import type { z } from "zod";

/** Ошибки zod по полям формы: для каждого поля — первая, самая важная («минимум 8 символов» раньше «нужна заглавная»). */
export function fieldIssues(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[String(issue.path[0])] ??= issue.message;
  return fields;
}
