import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { saveLabResult, directLabSale, saveDirectLabResult, markDirectSalePaid } from "@/lib/actions";
import { pkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LabPage() {
  const orders = await prisma.labOrder.findMany({
    orderBy: { id: "asc" },
    include: { visit: { include: { patient: true, doctor: true } }, labTest: true },
  });
  const pending = orders.filter((o) => o.status === "PENDING");
  const done = orders.filter((o) => o.status === "COMPLETED");
  const labTests = await prisma.labTest.findMany({ orderBy: { category: "asc" } });
  const direct = await prisma.directSale.findMany({ where: { kind: "LAB" }, orderBy: { createdAt: "desc" }, take: 10, include: { patient: true } });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Laboratory</h1>
      <p className="text-sm text-slate-600">Enter the result for each ordered test. When all tests for a visit are complete, the patient moves to Billing automatically. You can also do a test directly, without a doctor — see below.</p>

      {/* Direct lab, no doctor referral */}
      <form action={directLabSale} className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold">Direct lab test — no doctor needed</h2>
        <p className="text-sm text-slate-600">Enter the patient&apos;s initial data, pick tests, and print the lab receipt. This is added to the patient&apos;s record with date and time, and shows to all staff.</p>
        <div className="grid md:grid-cols-3 gap-2">
          <input name="name" required placeholder="Patient name *" className="border rounded p-2" />
          <input name="fatherName" placeholder="Father name" className="border rounded p-2" />
          <input name="cnic" placeholder="CNIC" className="border rounded p-2" />
          <input name="phone" required placeholder="Phone *" className="border rounded p-2" />
          <input name="age" type="number" placeholder="Age" className="border rounded p-2" />
          <select name="gender" className="border rounded p-2"><option>Male</option><option>Female</option><option>Other</option></select>
        </div>
        <div className="flex flex-wrap gap-2">
          {labTests.map((t) => (<label key={t.id} className="text-sm border rounded px-2 py-1"><input type="checkbox" name="labTestId" value={t.id} /> {t.name} ({t.category}) - {pkr(t.price)}</label>))}
        </div>
        <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Create direct lab receipt &amp; print</button>
      </form>

      {direct.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow">
          <h2 className="font-bold mb-2">Direct lab sales (no doctor)</h2>
          {direct.map((s) => {
            const items = JSON.parse(s.items || "[]") as { name: string; price: number; result: string }[];
            return (
              <div key={s.id} className="border-b py-2 text-sm">
                <div className="flex justify-between"><span><b>{s.patient.name}</b> — {s.createdAt.toLocaleString()} — {pkr(s.total)} — {s.paid ? "Paid" : "Unpaid"}</span><Link href={`/direct/${s.id}`} className="text-amc-dark font-bold underline">Print receipt / report</Link></div>
                {items.map((it, idx) => (
                  <form key={idx} action={saveDirectLabResult} className="flex gap-2 mt-1">
                    <input type="hidden" name="saleId" value={s.id} /><input type="hidden" name="index" value={idx} />
                    <span className="flex-1">{it.name}: <b>{it.result || "—"}</b></span>
                    <input name="result" placeholder="Enter result" className="border rounded p-1 flex-1" />
                    <button className="text-amc-dark font-bold">Save result</button>
                  </form>
                ))}
                {!s.paid && <form action={markDirectSalePaid} className="mt-1"><input type="hidden" name="saleId" value={s.id} /><button className="text-amc-dark font-bold text-sm">Mark paid</button></form>}
              </div>
            );
          })}
        </div>
      )}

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
            {done.map((o) => (<li key={o.id} className="border-b py-1">{o.visit.patient.name} - {o.labTest.name}: <b>{o.result}</b></li>))}
          </ul>
        )}
      </div>
    </div>
  );
}
