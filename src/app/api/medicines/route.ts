import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/session";

// Searchable, paginated medicine catalogue for staff pickers
// (Doctor, Direct Pharmacy, Billing) and the Pharmacy page.
// GET /api/medicines?q=para&category=General&page=1&perPage=50
// The catalogue holds 20,000+ DRAP-priced packs, so it is never
// loaded in full — only the matching page.
export async function GET(req: NextRequest) {
  const s = getStaffSession();
  if (!s) return NextResponse.json({ ok: false, error: "Please sign in as staff first." }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim();
  const category = (sp.get("category") || "").trim();
  const cats = (sp.get("cats") || "").split(",").map((c) => c.trim()).filter(Boolean);
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const perPage = Math.min(100, Math.max(10, parseInt(sp.get("perPage") || "50", 10) || 50));
  const where: { OR?: object[]; category?: string | { in: string[] } } = {};
  if (q) {
    where.OR = [
      { brandName: { contains: q, mode: "insensitive" } },
      { generic: { contains: q, mode: "insensitive" } },
      { manufacturer: { contains: q, mode: "insensitive" } },
    ];
  }
  if (cats.length > 0) where.category = { in: cats };
  else if (category && category !== "All") where.category = category;
  const [total, items] = await Promise.all([
    prisma.medicine.count({ where }),
    prisma.medicine.findMany({
      where,
      orderBy: [{ brandName: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: { id: true, brandName: true, generic: true, strength: true, category: true, dosageForm: true, manufacturer: true, price: true, packSize: true, tabletsPerPack: true, stock: true, drapRegNo: true, source: true },
    }),
  ]);
  return NextResponse.json({ ok: true, total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)), items });
}
