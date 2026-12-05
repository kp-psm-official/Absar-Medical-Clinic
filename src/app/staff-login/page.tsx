import { prisma } from "@/lib/prisma";
import { loginStaff } from "@/lib/actions";
import { STAFF_ROLES } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Staff login: lists ALL staff grouped by role. Pick your name, enter
// your PIN (set by Admin, default 1234 for seeded staff).
export default async function StaffLoginPage({ searchParams }: { searchParams: { error?: string } }) {
  const staff = await prisma.staff.findMany({ where: { active: true }, orderBy: [{ role: "asc" }, { name: "asc" }] });
  const grouped: Record<string, typeof staff> = {};
  for (const s of staff) { (grouped[s.role] = grouped[s.role] || []).push(s); }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Staff Login</h1>
      <p className="text-sm text-slate-600">Pick your name below, then enter your PIN. Admin sets PINs in the Admin portal. If you are testing, the demo role picker in the header still works.</p>
      {searchParams.error === "wrong-pin" && <div className="bg-red-100 text-red-900 p-3 rounded font-bold">Wrong PIN. Try again, or ask Admin to reset your PIN.</div>}
      {staff.length === 0 && <p className="text-sm text-slate-500">No staff accounts yet. Admin can add staff in Admin.</p>}
      {STAFF_ROLES.map((role) => {
        const list = grouped[role] || [];
        if (list.length === 0) return null;
        return (
          <div key={role} className="bg-white rounded-xl p-4 shadow">
            <h2 className="font-bold mb-2">{role} ({list.length})</h2>
            <div className="grid md:grid-cols-2 gap-3">
              {list.map((s) => (
                <form key={s.id} action={loginStaff} className="border rounded-lg p-3 space-y-2">
                  <input type="hidden" name="staffId" value={s.id} />
                  <div className="font-bold">{s.name}</div>
                  <div className="text-sm text-slate-600">{s.department} {s.canReceptionBilling ? "· Reception + Billing access" : ""}</div>
                  {s.about && <div className="text-sm text-slate-600">{s.about}</div>}
                  <div className="flex gap-2">
                    <input name="pin" type="password" inputMode="numeric" required placeholder="Enter PIN *" className="flex-1 border rounded p-2" />
                    <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Login</button>
                  </div>
                </form>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
