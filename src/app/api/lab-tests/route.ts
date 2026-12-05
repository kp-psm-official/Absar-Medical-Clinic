import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/session";

// Searchable, paginated lab test catalogue for staff pickers
// (Doctor, Direct Lab). GET /api/lab-tests?q=cbc&category=Blood
export async function GET(req: NextRequest) {
  const s = getStaffSession();
  if (!s) return NextResponse.json({ ok: false, error: "Please sign in as staff first." }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim();
  const category = (sp.get("category") || "").trim();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const perPage = Math.min(100, Math.max(10, parseInt(sp.get("perPage") || "50", 10) || 50));
  const where: { OR?: object[]; category?: string } = {};
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }];
  if (category && category !== "All") where.category = category;
  const [total, items] = await Promise.all([
    prisma.labTest.count({ where }),
    prisma.labTest.findMany({
      where,
      orderBy: [{ name: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: { id: true, name: true, category: true, price: true, normalRange: true },
    }),
  ]);
  return NextResponse.json({ ok: true, total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)), items });
}
