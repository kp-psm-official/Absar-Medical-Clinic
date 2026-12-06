import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { b2DisplayUrl } from "@/lib/b2";
import { hasAnyPermission, hasPermission, type Permission, type StaffAuthRecord } from "@/lib/rbac";

// Signed staff session stored in httpOnly cookie "amc-staff":
// "<id>:<role>:<url-encoded name>:<hmacHex>"
export type StaffSession = { id: number; role: string; name: string };

function getSigningKey(): Buffer {
  const raw =
    process.env.SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.DATABASE_URL ||
    "amc-rustam-mardan-session-key";
  return createHash("sha256").update(raw).digest();
}

export function signSessionToken(id: number, role: string, name: string): string {
  const payload = `${id}:${role}:${encodeURIComponent(name)}`;
  const sig = createHmac("sha256", getSigningKey()).update(payload).digest("hex");
  return `${payload}:${sig}`;
}

export function verifySessionToken(raw: string): StaffSession | null {
  if (!raw) return null;
  const lastColon = raw.lastIndexOf(":");
  if (lastColon <= 0) return null;
  const payload = raw.slice(0, lastColon);
  const sigHex = raw.slice(lastColon + 1);
  if (!/^[0-9a-f]{64}$/i.test(sigHex)) return null;

  const expectedHex = createHmac("sha256", getSigningKey()).update(payload).digest("hex");
  const sigBuf = Buffer.from(sigHex, "hex");
  const expBuf = Buffer.from(expectedHex, "hex");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;

  const parts = payload.split(":");
  const id = parseInt(parts[0] || "", 10);
  const role = parts[1] || "";
  if (!Number.isFinite(id) || !role) return null;
  return { id, role, name: decodeURIComponent(parts.slice(2).join(":") || "") };
}

export function getStaffSession(): StaffSession | null {
  const raw = cookies().get("amc-staff")?.value || "";
  return verifySessionToken(raw);
}

export async function getActiveStaffRecord(): Promise<StaffAuthRecord | null> {
  const s = getStaffSession();
  if (!s) return null;
  const staff = await prisma.staff.findUnique({
    where: { id: s.id },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      department: true,
      photoUrl: true,
      active: true,
      canReceptionBilling: true,
      canVerifyLab: true,
      doctorId: true,
      doctor: { select: { photoUrl: true } },
    },
  });
  if (!staff || !staff.active) return null;
  const resolvedPhoto = b2DisplayUrl(staff.photoUrl || staff.doctor?.photoUrl || "");
  return {
    id: staff.id,
    name: staff.name,
    username: staff.username,
    role: staff.role,
    department: staff.department,
    photoUrl: resolvedPhoto,
    active: staff.active,
    canReceptionBilling: staff.canReceptionBilling,
    canVerifyLab: staff.canVerifyLab,
    doctorId: staff.doctorId,
  };
}

export function requireStaff(): StaffSession {
  const s = getStaffSession();
  if (!s) {
    const e = new Error("Please sign in as staff first.");
    (e as Error & { status?: number }).status = 401;
    throw e;
  }
  return s;
}

export async function requireActiveStaff(): Promise<StaffAuthRecord> {
  const staff = await getActiveStaffRecord();
  if (!staff) {
    const e = new Error("Please sign in with an active staff account.");
    (e as Error & { status?: number }).status = 401;
    throw e;
  }
  return staff;
}

export async function requirePermission(perm: Permission | Permission[]): Promise<StaffAuthRecord> {
  const staff = await requireActiveStaff();
  const list = Array.isArray(perm) ? perm : [perm];
  if (!hasAnyPermission(staff, list)) {
    const e = new Error(`Access denied. Your role (${staff.role}) is not permitted to perform this action.`);
    (e as Error & { status?: number }).status = 403;
    throw e;
  }
  return staff;
}

export function requireAdmin(): StaffSession {
  const s = requireStaff();
  if (s.role !== "ADMIN") {
    const e = new Error("Admin only.");
    (e as Error & { status?: number }).status = 403;
    throw e;
  }
  return s;
}

export { hasPermission, hasAnyPermission };
