import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

/** Разделы только для SUPERADMIN (внутри /admin). */
const SUPERADMIN_ONLY = ["/admin/shops", "/admin/admins"];
/** Разделы, где нужен любой вошедший пользователь. */
const AUTH_ONLY = ["/profile", "/checkout", "/orders"];

const startsWith = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const signedIn = Boolean(token && !token.error);

  const toLogin = () => {
    const url = new URL("/login", req.url);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  };

  if (pathname.startsWith("/admin")) {
    if (!signedIn) return toLogin();
    const role = token!.role;
    if (role !== "ADMIN" && role !== "SUPERADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (startsWith(pathname, SUPERADMIN_ONLY) && role !== "SUPERADMIN") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  if (startsWith(pathname, AUTH_ONLY) && !signedIn) return toLogin();

  // Вошедшему пользователю страницы входа/регистрации не нужны
  if ((pathname === "/login" || pathname === "/register") && signedIn) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/profile/:path*", "/checkout/:path*", "/orders/:path*", "/login", "/register"],
};
