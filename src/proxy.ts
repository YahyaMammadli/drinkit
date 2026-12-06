import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, hasLocale, matchLocale } from "@/i18n/config";

/** Разделы только для SUPERADMIN (внутри /admin). */
const SUPERADMIN_ONLY = ["/admin/shops", "/admin/admins", "/admin/currencies", "/admin/design", "/admin/customers"];
/** Разделы, где нужен любой вошедший пользователь. */
const AUTH_ONLY = ["/profile", "/orders"];

const startsWith = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1. Без префикса языка — редирект на язык из cookie или Accept-Language
  const first = pathname.split("/")[1];
  if (!hasLocale(first)) {
    const cookie = req.cookies.get(LOCALE_COOKIE)?.value;
    const locale = hasLocale(cookie) ? cookie : matchLocale(req.headers.get("accept-language"));
    const url = req.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  const locale = first;
  const path = pathname.slice(locale.length + 1) || "/";
  const at = (p: string) => new URL(`/${locale}${p === "/" ? "" : p}`, req.url);

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const signedIn = Boolean(token && !token.error);
  const toLogin = () => {
    const url = at("/login");
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  };

  let res: NextResponse;
  if (path.startsWith("/admin")) {
    if (!signedIn) return toLogin();
    const role = token!.role;
    if (role !== "ADMIN" && role !== "SUPERADMIN") return NextResponse.redirect(at("/"));
    if (startsWith(path, SUPERADMIN_ONLY) && role !== "SUPERADMIN") return NextResponse.redirect(at("/admin"));
    res = NextResponse.next();
  } else if (startsWith(path, AUTH_ONLY) && !signedIn) {
    return toLogin();
  } else if ((path === "/login" || path === "/register") && signedIn) {
    // Вошедшему пользователю страницы входа/регистрации не нужны
    return NextResponse.redirect(at("/"));
  } else {
    res = NextResponse.next();
  }

  // Запоминаем выбранный язык для следующих заходов без префикса
  if (req.cookies.get(LOCALE_COOKIE)?.value !== locale) {
    res.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 24 * 60 * 60, sameSite: "lax" });
  }
  return res;
}

export const config = {
  // Всё, кроме API, служебных путей Next и файлов с расширением (uploads, favicon)
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};

