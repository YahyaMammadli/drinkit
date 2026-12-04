/**
 * Ошибка API: HTTP-статус + код. Текст подставляется из словаря на языке запроса
 * (errors[code] с параметрами из details) — см. route() в lib/api/handler.ts.
 */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details?: Record<string, unknown>,
  ) {
    super(code);
  }
}
