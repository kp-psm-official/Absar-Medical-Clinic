import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { signSessionToken } from "@/lib/session";
import { getDefaultPortalForRole } from "@/lib/rbac";

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";
}

// Staff login with scrypt verification, HMAC-signed cookie, login audit history,
// lastLoginAt tracking, and 15-minute brute-force rate limiting.
export async function POST(request: Request) {
  const ipAddress = getClientIp(request);
  try {
    const body = await request.json().catch(() => ({}));
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }

    // Rate-limit check: 5+ failed attempts for same username or IP in 15 minutes
    const windowStart = new Date(Date.now() - RATE_WINDOW_MS);
    const recentFailures = await prisma.loginAudit.count({
      where: {
        success: false,
        createdAt: { gte: windowStart },
        OR: [
          { username },
          ...(ipAddress ? [{ ipAddress }] : []),
        ],
      },
    });
    if (recentFailures >= MAX_FAILED_ATTEMPTS) {
      await prisma.loginAudit.create({
        data: { username, success: false, ipAddress, reason: "RATE_LIMITED" },
      });
      return NextResponse.json(
        { ok: false, error: "Too many failed login attempts. Please wait 15 minutes or contact Admin." },
        { status: 429 }
      );
    }

    const staff =
      (await prisma.staff.findFirst({ where: { username }, orderBy: { id: "asc" } })) ||
      (await prisma.staff.findFirst({ where: { username: "", name: { equals: username, mode: "insensitive" } } }));

    if (!staff) {
      await prisma.loginAudit.create({
        data: { username, success: false, ipAddress, reason: "UNKNOWN_USER" },
      });
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }

    if (!staff.active) {
      await prisma.loginAudit.create({
        data: { username, staffId: staff.id, role: staff.role, success: false, ipAddress, reason: "ACCOUNT_INACTIVE" },
      });
      return NextResponse.json(
        { ok: false, error: "Your staff account is inactive. Please contact the Clinic Admin." },
        { status: 403 }
      );
    }

    if (!staff.passwordHash || !verifyPassword(password, staff.passwordHash)) {
      await prisma.loginAudit.create({
        data: { username, staffId: staff.id, role: staff.role, success: false, ipAddress, reason: "INVALID_PASSWORD" },
      });
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }

    await Promise.all([
      prisma.staff.update({ where: { id: staff.id }, data: { lastLoginAt: new Date() } }),
      prisma.loginAudit.create({
        data: { username: staff.username || username, staffId: staff.id, role: staff.role, success: true, ipAddress, reason: "LOGIN_OK" },
      }),
    ]);

    const token = signSessionToken(staff.id, staff.role, staff.name);
    cookies().set("amc-staff", token, {
      path: "/",
      maxAge: 60 * 60 * 12,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return NextResponse.json({
      ok: true,
      role: staff.role,
      name: staff.name,
      redirectTo: getDefaultPortalForRole(staff.role),
    });
  } catch (e) {
    console.error("Staff login failed:", e);
    return NextResponse.json({ ok: false, error: "Sign-in is unavailable right now. Please try again." }, { status: 500 });
  }
}
