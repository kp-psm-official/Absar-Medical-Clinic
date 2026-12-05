import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/patients?q=... — fast patient search for the register form.
// Uses the indexed fields (name, fatherName, cnic, phone) so typing
// suggests the same entry and duplicates are caught early.
export async function GET(req: Request) {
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
