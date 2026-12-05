import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { signSessionToken } from "@/lib/session";

// Staff login (JSON route). Staff sign in with username and password set
// by Admin in the Admin portal. Passwords are checked against scrypt hash
// and sessions are stored in an HMAC-signed httpOnly cookie.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!username || !password) {
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }

    const staff =
      (await prisma.staff.findFirst({ where: { username }, orderBy: { id: "asc" } })) ||
      (await prisma.staff.findFirst({ where: { username: "", name: { equals: username, mode: "insensitive" } } }));

    if (!staff || !staff.active || !staff.passwordHash || !verifyPassword(password, staff.passwordHash)) {
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }

    const token = signSessionToken(staff.id, staff.role, staff.name);
    cookies().set("amc-staff", token, {
      path: "/",
      maxAge: 60 * 60 * 12,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return NextResponse.json({ ok: true, role: staff.role, name: staff.name });
  } catch (e) {
    console.error("Staff login failed:", e);
    return NextResponse.json({ ok: false, error: "Sign-in is unavailable right now. Please try again." }, { status: 500 });
  }
}
