import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Temporary diagnostic only: lists staff usernames and whether a
// password hash is set. No hashes, PINs or passwords are returned.
export async function GET() {
  const staff = await prisma.staff.findMany({
    select: { id: true, name: true, username: true, role: true, active: true, passwordHash: true },
  });
  return NextResponse.json(
    staff.map((s) => ({ id: s.id, name: s.name, username: s.username, role: s.role, active: s.active, hasPassword: s.passwordHash.length > 0 }))
  );
}
