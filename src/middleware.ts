import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Staff portals require a staff login. The public pages — home,
// online appointments, staff login itself, and static files — stay open.
// Admin pages (/admin, /setup) are ADMIN only: any other signed-in
// staff member is sent to the Dashboard. The cookie is
// "<id>:<role>:<name>", so the role is checked here as well as in the
// Admin page and the admin API routes.
const STAFF_PATHS = ["/dashboard", "/reception", "/doctor", "/lab", "/billing", "/pharmacy", "/admin", "/setup", "/direct"];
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
