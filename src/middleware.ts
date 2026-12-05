import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Staff portals require a staff login. The public pages — home,
// online appointments, staff login itself, and static files — stay open.
const STAFF_PATHS = ["/dashboard", "/reception", "/doctor", "/lab", "/billing", "/pharmacy", "/admin", "/setup", "/direct"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsLogin = STAFF_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!needsLogin) return NextResponse.next();
  if (request.cookies.get("amc-staff")) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/staff-login";
  return NextResponse.redirect(url);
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
    "/billing",
    "/billing/:path*",
    "/pharmacy",
    "/pharmacy/:path*",
    "/admin",
    "/admin/:path*",
    "/setup",
    "/setup/:path*",
    "/direct",
    "/direct/:path*",
  ],
};
