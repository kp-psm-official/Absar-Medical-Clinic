import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveStaffRecord, hasAnyPermission } from "@/lib/session";

// GET /api/patients?q=... — restricted to staff permitted to search patients
// (Admin, Receptionist, Doctor, Nurse). Lab & Pharmacy cannot enumerate all patients.
export async function GET(req: Request) {
  const staff = await getActiveStaffRecord();
  if (!staff) {
    return NextResponse.json({ ok: false, error: "Please sign in as staff first." }, { status: 401 });
  }
  if (!hasAnyPermission(staff, ["PATIENT_SEARCH_RECEPTION", "PATIENT_SEARCH_CLINICAL"])) {
    return NextResponse.json({ ok: false, error: `Access denied for role ${staff.role}.` }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (q.length < 2) return NextResponse.json([]);

  const patients = await prisma.patient.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { fatherName: { contains: q, mode: "insensitive" } },
        { cnic: { contains: q } },
        { phone: { contains: q } },
        { address: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, name: true, fatherName: true, cnic: true, phone: true, address: true, age: true, gender: true },
  });
  return NextResponse.json(patients);
}
