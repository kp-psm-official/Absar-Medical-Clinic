import { prisma } from "@/lib/prisma";
import { saveLabResult } from "@/lib/actions";

export const dynamic = "force-dynamic";

export default async function LabPage() {
  const orders = await prisma.labOrder.findMany({
    orderBy: { id: "asc" },
    include: { visit: { include: { patient: true, doctor: true } }, labTest: true },
  });
  const pending = orders.filter((o) => o.status === "PENDING");
  const done = orders.filter((o) => o.status === "COMPLETED");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Laboratory</h1>
      <p className="text-sm text-slate-600">Enter the result for each ordered test. When all tests for a visit are complete, the patient moves to Billing automatically.</p>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Pending tests ({pending.length})</h2>
        {pending.length === 0 && <p className="text-sm text-slate-500">No pending tests.</p>}
        {pending.map((o) => (
          <form key={o.id} action={saveLabResult} className="border-b py-3 space-y-2">
            <input type="hidden" name="orderId" value={o.id} />
            <div className="font-bold">{o.visit.patient.name} - {o.labTest.name}</div>
            <div className="text-sm text-slate-600">Doctor: {o.visit.doctor.name} &middot; Normal range: {o.labTest.normalRange || "-"} &middot; Visit #{o.visitId}</div>
            <div className="flex gap-2">
              <input name="result" required placeholder="Enter result, e.g. Hb 13.2 g/dL - normal" className="flex-1 border rounded p-2" />
              <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Save result</button>
            </div>
          </form>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Completed tests</h2>
        {done.length === 0 ? <p className="text-sm text-slate-500">None yet.</p> : (
          <ul className="text-sm space-y-1">
            {done.map((o) => (
              <li key={o.id} className="border-b py-1">{o.visit.patient.name} - {o.labTest.name}: <b>{o.result}</b></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
