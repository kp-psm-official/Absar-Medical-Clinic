import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Edge middleware gate: redirects unauthenticated visitors from all HMS routes
// to /staff-login, and blocks /admin + /setup for non-ADMIN cookies.
// Full cryptographic HMAC verification & DB active/RBAC checks run on every
// server component and API route via src/lib/session.ts and src/lib/api-route.ts.
const STAFF_PATHS = [
  "/dashboard",
  "/reception",
  "/doctor",
  "/lab",
  "/lab-report",
  "/billing",
  "/pharmacy",
  "/reports",
  "/admin",
  "/setup",
  "/direct",
];
const ADMIN_PATHS = ["/admin", "/setup"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsLogin = STAFF_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!needsLogin) return NextResponse.next();

  const cookie = request.cookies.get("amc-staff")?.value || "";
  if (!cookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/staff-login";
    return NextResponse.redirect(url);
  }

  const role = cookie.split(":")[1] || "";
  const needsAdmin = ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (needsAdmin && role !== "ADMIN") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/reception",
    "/reception/:path*",
    "/doctor",
    "/doctor/:path*",
    "/lab",
    "/lab/:path*",
    "/lab-report",
    "/lab-report/:path*",
    "/billing",
    "/billing/:path*",
    "/pharmacy",
    "/pharmacy/:path*",
    "/reports",
    "/reports/:path*",
    "/admin",
    "/admin/:path*",
    "/setup",
    "/setup/:path*",
    "/direct",
    "/direct/:path*",
  ],
};
