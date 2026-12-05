import { cookies } from "next/headers";

// Staff session, same as the /api/login route sets it:
// cookie "amc-staff" = "<id>:<role>:<url-encoded name>", httpOnly.
// Server actions used to trust any request; the JSON API routes check
// this cookie instead. Public routes (online booking) need no session.
export type StaffSession = { id: number; role: string; name: string };

export function getStaffSession(): StaffSession | null {
  const raw = cookies().get("amc-staff")?.value || "";
  if (!raw) return null;
  const parts = raw.split(":");
  const id = parseInt(parts[0] || "", 10);
  const role = parts[1] || "";
  if (!Number.isFinite(id) || !role) return null;
  return { id, role, name: decodeURIComponent(parts.slice(2).join(":") || "") };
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
