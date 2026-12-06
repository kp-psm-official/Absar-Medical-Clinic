import type { PrismaClient } from "@prisma/client";
import type { StaffAuthRecord } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import {
  isSameIdentityPatient,
  normalizeCnic,
  normalizePersonName,
  normalizePhone,
  type PatientIdentityInput,
} from "@/lib/patient-normalize";

export {
  isSameIdentityPatient,
  normalizeCnic,
  normalizePersonName,
  normalizePhone,
  type PatientIdentityInput,
};

export interface CompactPatientRecord {
  id: number;
  name: string;
  fatherName: string;
  cnic: string;
  phone: string;
  address: string;
  age: number;
  gender: string;
  dob: string;
  emergencyContact: string;
  allergies: string;
  medicalHistory: string;
  createdAt: Date;
}

function mergeDistinctStrings(a: string, b: string, sep = "; "): string {
  const parts = new Map<string, string>();
  for (const chunk of `${a || ""}${sep}${b || ""}`.split(/[;\n]+/)) {
    const clean = chunk.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!parts.has(key)) parts.set(key, clean);
  }
  return Array.from(parts.values()).join(sep);
}

export async function findMatchingPatient(
  db: PrismaClient,
  input: PatientIdentityInput,
  excludePatientId?: number
) {
  const normPhone = normalizePhone(input.phone || "");
  const normCnic = normalizeCnic(input.cnic || "");
  const normName = normalizePersonName(input.name || "");

  if (!normCnic && (!normPhone || !normName)) return null;

  const phoneTail = normPhone.length >= 7 ? normPhone.slice(-7) : "";
  const cnicTail = normCnic.length >= 6 ? normCnic.slice(-6) : "";
  const trimmedName = (input.name || "").trim();

  const orClauses = [
    ...(cnicTail ? [{ cnic: { contains: cnicTail } }] : []),
    ...(phoneTail ? [{ phone: { contains: phoneTail } }] : []),
    ...(trimmedName ? [{ name: { equals: trimmedName, mode: "insensitive" as const } }] : []),
  ];

  if (orClauses.length === 0) return null;

  const candidates = await db.patient.findMany({
    where: {
      ...(excludePatientId ? { id: { not: excludePatientId } } : {}),
      OR: orClauses,
    },
    orderBy: { id: "asc" },
    take: 50,
  });

  return candidates.find((c) => isSameIdentityPatient(c, input)) || null;
}

export async function mergePatientsTransactional(
  db: PrismaClient,
  primaryId: number,
  duplicateIds: number[],
  user?: StaffAuthRecord | null,
  actionName: "PATIENTS_MERGED" | "PATIENTS_AUTO_MERGED" = "PATIENTS_MERGED"
) {
  const uniqueDupIds = Array.from(new Set(duplicateIds)).filter((id) => id && id !== primaryId);
  if (uniqueDupIds.length === 0) return null;

  const merged = await db.$transaction(async (tx) => {
    const primary = await tx.patient.findUnique({ where: { id: primaryId } });
    if (!primary) return null;
    const dups = await tx.patient.findMany({
      where: { id: { in: uniqueDupIds } },
      orderBy: { id: "asc" },
    });
    if (dups.length === 0) return null;

    let fatherName = primary.fatherName;
    let cnic = primary.cnic;
    let phone = normalizePhone(primary.phone) || primary.phone;
    let address = primary.address;
    let age = primary.age;
    let dob = primary.dob;
    let emergencyContact = primary.emergencyContact;
    let allergies = primary.allergies;
    let medicalHistory = primary.medicalHistory;

    for (const d of dups) {
      if (!fatherName && d.fatherName) fatherName = d.fatherName;
      if (!cnic && d.cnic) cnic = d.cnic;
      if (!phone && d.phone) phone = normalizePhone(d.phone) || d.phone;
      if ((!address || d.address.length > address.length) && d.address) address = d.address;
      if ((!age || age <= 0) && d.age > 0) age = d.age;
      if (!dob && d.dob) dob = d.dob;
      if (!emergencyContact && d.emergencyContact) emergencyContact = d.emergencyContact;
      allergies = mergeDistinctStrings(allergies, d.allergies);
      medicalHistory = mergeDistinctStrings(medicalHistory, d.medicalHistory);
    }

    const foundDupIds = dups.map((d) => d.id);

    await tx.visit.updateMany({ where: { patientId: { in: foundDupIds } }, data: { patientId: primaryId } });
    await tx.directSale.updateMany({ where: { patientId: { in: foundDupIds } }, data: { patientId: primaryId } });
    await tx.patientRecall.updateMany({ where: { patientId: { in: foundDupIds } }, data: { patientId: primaryId } });
    await tx.workflowNotification.updateMany({ where: { patientId: { in: foundDupIds } }, data: { patientId: primaryId } });
    await tx.auditLog.updateMany({ where: { patientId: { in: foundDupIds } }, data: { patientId: primaryId } });

    await tx.patient.update({
      where: { id: primaryId },
      data: { fatherName, cnic, phone, address, age, dob, emergencyContact, allergies, medicalHistory },
    });

    await tx.patient.deleteMany({ where: { id: { in: foundDupIds } } });

    return { primaryId, mergedIds: foundDupIds, primaryName: primary.name };
  });

  if (merged) {
    await writeAuditLog({
      user,
      action: actionName,
      entityType: "Patient",
      entityId: merged.primaryId,
      patientId: merged.primaryId,
      previousValue: { mergedDuplicateIds: merged.mergedIds },
      newValue: { keptPatientId: merged.primaryId, name: merged.primaryName },
    });
  }

  return merged;
}

export interface DuplicateReviewGroup {
  key: string;
  primary: CompactPatientRecord;
  others: CompactPatientRecord[];
  reason: "EXACT_IDENTITY" | "SAME_PHONE";
}

export async function findDuplicatePatientGroups(db: PrismaClient): Promise<{
  exactGroups: DuplicateReviewGroup[];
  samePhoneGroups: DuplicateReviewGroup[];
}> {
  const all = await db.patient.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true,
      name: true,
      fatherName: true,
      cnic: true,
      phone: true,
      address: true,
      age: true,
      gender: true,
      dob: true,
      emergencyContact: true,
      allergies: true,
      medicalHistory: true,
      createdAt: true,
    },
  });

  // Union-find over exact identity edges
  const parent = new Map<number, number>();
  for (const p of all) parent.set(p.id, p.id);
  const findRoot = (id: number): number => {
    let cur = id;
    while (parent.get(cur) !== cur) cur = parent.get(cur)!;
    return cur;
  };
  const union = (a: number, b: number) => {
    const ra = findRoot(a);
    const rb = findRoot(b);
    if (ra === rb) return;
    if (ra < rb) parent.set(rb, ra);
    else parent.set(ra, rb);
  };

  const byCnic = new Map<string, CompactPatientRecord[]>();
  const byNamePhone = new Map<string, CompactPatientRecord[]>();
  const byPhone = new Map<string, CompactPatientRecord[]>();

  for (const p of all) {
    const c = normalizeCnic(p.cnic);
    if (c.length >= 9) {
      const list = byCnic.get(c) || [];
      list.push(p);
      byCnic.set(c, list);
    }
    const ph = normalizePhone(p.phone);
    const nm = normalizePersonName(p.name);
    if (ph.length >= 7) {
      const plist = byPhone.get(ph) || [];
      plist.push(p);
      byPhone.set(ph, plist);
      if (nm) {
        const key = `${ph}|${nm}`;
        const nlist = byNamePhone.get(key) || [];
        nlist.push(p);
        byNamePhone.set(key, nlist);
      }
    }
  }

  for (const list of Array.from(byCnic.values())) {
    if (list.length < 2) continue;
    for (let i = 1; i < list.length; i++) union(list[0].id, list[i].id);
  }
  for (const list of Array.from(byNamePhone.values())) {
    if (list.length < 2) continue;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (isSameIdentityPatient(list[i], list[j])) union(list[i].id, list[j].id);
      }
    }
  }

  const exactClusters = new Map<number, CompactPatientRecord[]>();
  for (const p of all) {
    const root = findRoot(p.id);
    const list = exactClusters.get(root) || [];
    list.push(p);
    exactClusters.set(root, list);
  }

  const exactGroups: DuplicateReviewGroup[] = [];
  for (const [root, list] of Array.from(exactClusters.entries())) {
    if (list.length < 2) continue;
    exactGroups.push({
      key: `exact-${root}`,
      primary: list[0],
      others: list.slice(1),
      reason: "EXACT_IDENTITY",
    });
  }

  const samePhoneGroups: DuplicateReviewGroup[] = [];
  for (const [ph, list] of Array.from(byPhone.entries())) {
    if (list.length < 2) continue;
    // Exclude pairs that are already purely in one exact cluster
    const distinctRoots = new Set(list.map((p) => findRoot(p.id)));
    if (distinctRoots.size < 2) continue;
    samePhoneGroups.push({
      key: `phone-${ph}`,
      primary: list[0],
      others: list.slice(1),
      reason: "SAME_PHONE",
    });
  }

  return { exactGroups, samePhoneGroups };
}

export async function autoMergeExactDuplicates(
  db: PrismaClient,
  user?: StaffAuthRecord | null
): Promise<number> {
  const { exactGroups } = await findDuplicatePatientGroups(db);
  let mergedProfiles = 0;
  for (const g of exactGroups) {
    const res = await mergePatientsTransactional(
      db,
      g.primary.id,
      g.others.map((o) => o.id),
      user,
      "PATIENTS_AUTO_MERGED"
    );
    if (res) mergedProfiles += res.mergedIds.length;
  }
  return mergedProfiles;
}
