import { NextResponse } from "next/server";
import { getActiveStaffRecord } from "@/lib/session";
import { getRemainingTaskTickerItems } from "@/lib/ticker";

export const dynamic = "force-dynamic";

export async function GET() {
  const staff = await getActiveStaffRecord();
  if (!staff) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const tasks = await getRemainingTaskTickerItems(staff);
  return NextResponse.json({ ok: true, tasks });
}
