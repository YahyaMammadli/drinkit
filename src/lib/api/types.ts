/** Формат ошибки API — общий для сервера и клиента. */
export type ApiError = {
  error: { code: string; message: string; fields?: Record<string, string>; [k: string]: unknown };
};
