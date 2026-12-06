import { prisma } from "@/lib/prisma";
import type { StaffAuthRecord } from "@/lib/rbac";

export interface AuditEntry {
  user?: Pick<StaffAuthRecord, "id" | "role" | "name"> | null;
  action: string;
  entityType?: string;
  entityId?: number | null;
  patientId?: number | null;
  visitId?: number | null;
  previousValue?: unknown;
  newValue?: unknown;
  reason?: string;
}

function serialize(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "string") return val.slice(0, 1000);
  try {
    return JSON.stringify(val).slice(0, 1000);
  } catch {
    return String(val).slice(0, 1000);
  }
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.user?.id ?? null,
        userRole: entry.user?.role ?? "",
        userName: entry.user?.name ?? "",
        action: entry.action,
        entityType: entry.entityType ?? "",
        entityId: entry.entityId ?? null,
        patientId: entry.patientId ?? null,
        visitId: entry.visitId ?? null,
        previousValue: serialize(entry.previousValue),
        newValue: serialize(entry.newValue),
        reason: (entry.reason ?? "").slice(0, 500),
      },
    });
  } catch (e) {
    console.error("Audit log write error:", e);
  }
}
