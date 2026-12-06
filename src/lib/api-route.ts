import { NextRequest, NextResponse } from "next/server";
import { getActiveStaffRecord, getStaffSession } from "@/lib/session";
import { hasAnyPermission, type Permission, type StaffAuthRecord } from "@/lib/rbac";
import type { HandlerResult } from "@/lib/handlers";

// Shared helper for JSON/form API routes with strict server-side RBAC.
// access can be:
//   "public"     — no login needed (online appointment booking/cancellation)
//   "staff"      — any active signed-in staff member
//   "admin"      — ADMIN role only (active DB check)
//   Permission   — single RBAC permission checked against live Staff record
//   Permission[] — any of the listed RBAC permissions
export type RouteAccess = "public" | "staff" | "admin" | Permission | Permission[];

export function apiRoute(
  access: RouteAccess,
  handler: (form: FormData, req: NextRequest, staff: StaffAuthRecord | null) => Promise<HandlerResult>
) {
  return async function POST(req: NextRequest) {
    const wantsJson =
      req.nextUrl.searchParams.get("json") === "1" ||
      (req.headers.get("accept") || "").includes("application/json");

    try {
      let staff: StaffAuthRecord | null = null;
      if (access !== "public") {
        const s = getStaffSession();
        if (!s) {
          return NextResponse.json({ ok: false, error: "Please sign in as staff first." }, { status: 401 });
        }
        staff = await getActiveStaffRecord();
        if (!staff) {
          return NextResponse.json({ ok: false, error: "Account is inactive or invalid. Please sign in again." }, { status: 401 });
        }
        if (access === "admin" && staff.role !== "ADMIN") {
          return NextResponse.json({ ok: false, error: "Access denied: Administrator only." }, { status: 403 });
        }
        if (access !== "staff" && access !== "admin") {
          const perms = Array.isArray(access) ? access : [access];
          if (!hasAnyPermission(staff, perms)) {
            return NextResponse.json(
              { ok: false, error: `Access denied for role ${staff.role}.` },
              { status: 403 }
            );
          }
        }
      }

      const form = await req.formData();
      const result = await handler(form, req, staff);
      if (wantsJson) return NextResponse.json({ ok: true, redirect: result.redirect });
      return NextResponse.redirect(new URL(result.redirect, req.url), 303);
    } catch (e) {
      const err = e as Error & { status?: number };
      console.error("API route error:", err);
      const status = err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
      const message = status === 500 ? "Something went wrong. Please try again." : err.message;
      if (wantsJson) return NextResponse.json({ ok: false, error: message }, { status });
      const back = req.headers.get("referer") || "/";
      const url = new URL(back, req.url);
      url.searchParams.set("error", status === 403 ? "forbidden" : "1");
      return NextResponse.redirect(url, 303);
    }
  };
}
