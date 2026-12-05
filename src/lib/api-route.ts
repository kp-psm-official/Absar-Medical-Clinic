import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/session";
import type { HandlerResult } from "@/lib/handlers";

// Shared helper for the JSON API routes that replaced the server
// actions. A route handler is a small function like:
//
//   export const POST = apiRoute("staff", async (form) => registerPatient(form));
//
// "public"  — no login needed (online appointment booking).
// "staff"   — any signed-in staff member.
// "admin"   — ADMIN role only.
//
// The handler returns { redirect: "/somewhere" }; the browser form
// then follows that URL. API clients that send Accept:
// application/json (or ?json=1) get { ok: true, redirect } instead,
// so a failed form can be checked with curl.
export type RouteRole = "public" | "staff" | "admin";

export function apiRoute(
  role: RouteRole,
  handler: (form: FormData, req: NextRequest) => Promise<HandlerResult>
) {
  return async function POST(req: NextRequest) {
    try {
      if (role !== "public") {
        const s = getStaffSession();
        if (!s) return NextResponse.json({ ok: false, error: "Please sign in as staff first." }, { status: 401 });
        if (role === "admin" && s.role !== "ADMIN") {
          return NextResponse.json({ ok: false, error: "Admin only." }, { status: 403 });
        }
      }
      const form = await req.formData();
      const result = await handler(form, req);
      const wantsJson =
        req.nextUrl.searchParams.get("json") === "1" ||
        (req.headers.get("accept") || "").includes("application/json");
      if (wantsJson) return NextResponse.json({ ok: true, redirect: result.redirect });
      return NextResponse.redirect(new URL(result.redirect, req.url), 303);
    } catch (e) {
      const err = e as Error & { status?: number };
      console.error("API route error:", err);
      const wantsJson =
        req.nextUrl.searchParams.get("json") === "1" ||
        (req.headers.get("accept") || "").includes("application/json");
      const status = err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
      const message = status === 500 ? "Something went wrong. Please try again." : err.message;
      if (wantsJson) return NextResponse.json({ ok: false, error: message }, { status });
      // Browser form posts go back to where they came from with an
      // error flag instead of a white 500 page.
      const back = req.headers.get("referer") || "/";
      const url = new URL(back, req.url);
      url.searchParams.set("error", "1");
      return NextResponse.redirect(url, 303);
    }
  };
}
