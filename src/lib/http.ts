"use client";

import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { getSession, signOut } from "next-auth/react";
import type { ApiError } from "@/lib/api/types";

/**
 * axios-клиент сайта.
 * - подставляет access-токен из сессии NextAuth;
 * - на 401 запрашивает сессию заново (jwt-callback выполнит ротацию refresh-токена)
 *   и повторяет запрос один раз; если не вышло — выход.
 */
export const http = axios.create({ baseURL: "/api", headers: { "Content-Type": "application/json" } });

let accessToken: string | null = null;
let locale = "ru";
export const setHttpLocale = (l: string) => {
  locale = l;
};
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

// Несколько одновременных 401 ждут одно обновление
let refreshing: Promise<string | null> | null = null;
function refreshAccessToken() {
  refreshing ??= getSession()
    .then((s) => {
      if (!s || s.error) return null;
      accessToken = s.accessToken;
      return s.accessToken;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

http.interceptors.request.use((config) => {
  config.headers["x-locale"] = locale;
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (error.response?.status !== 401 || !original || original._retry || !accessToken) {
      throw error;
    }
    original._retry = true;
    const token = await refreshAccessToken();
    if (!token) {
      accessToken = null;
      await signOut({ callbackUrl: `/${locale}/login` });
      throw error;
    }
    original.headers.Authorization = `Bearer ${token}`;
    return http(original);
  },
);

/** Достаёт сообщение и ошибки полей из ответа API. */
export function apiError(e: unknown, networkMessage = "") {
  if (axios.isAxiosError<ApiError>(e) && e.response?.data?.error) {
    const { message, fields, code, ...rest } = e.response.data.error;
    return { message, fields: fields ?? {}, code, ...rest } as {
      message: string;
      code: string;
      fields: Record<string, string>;
      [k: string]: unknown;
    };
  }
  return { message: networkMessage, code: "NETWORK", fields: {} as Record<string, string> };
}
