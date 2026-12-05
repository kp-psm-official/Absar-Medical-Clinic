import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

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

export function requireStaff(): StaffSession {
  const s = getStaffSession();
  if (!s) {
    const e = new Error("Please sign in as staff first.");
    (e as Error & { status?: number }).status = 401;
    throw e;
  }
  return s;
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
