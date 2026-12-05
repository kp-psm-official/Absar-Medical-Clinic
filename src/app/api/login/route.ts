import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";

// Staff login (JSON route). Staff sign in with the username and
// password set for them by Admin in the Admin portal. Passwords are
// checked against the stored scrypt hash only; no credentials are
// ever returned or shown here.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!username || !password) {
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }
    const staff =
      (await prisma.staff.findFirst({ where: { username } })) ||
      (await prisma.staff.findFirst({ where: { name: { equals: username, mode: "insensitive" } } }));
    if (!staff || !staff.active || !staff.passwordHash || !verifyPassword(password, staff.passwordHash)) {
      return NextResponse.json({ ok: false, error: "Incorrect username or password." }, { status: 401 });
    }
    cookies().set("amc-staff", `${staff.id}:${staff.role}:${encodeURIComponent(staff.name)}`, {
      path: "/",
      maxAge: 60 * 60 * 12,
      httpOnly: true,
      sameSite: "lax",
    });
    return NextResponse.json({ ok: true, role: staff.role, name: staff.name });
  } catch (e) {
    console.error("Staff login failed:", e);
    return NextResponse.json({ ok: false, error: "Sign-in is unavailable right now. Please try again." }, { status: 500 });
  }
}
