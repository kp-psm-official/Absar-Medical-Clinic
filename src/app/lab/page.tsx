import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

// Laboratory (Pakistani standard). Every test lists ALL of its
// parameters with their normal ranges — for CBC: Haemoglobin,
// Platelets, WBC, RBC, Haematocrit, MCV, MCH, MCHC, Neutrophils,
// Lymphocytes, Monocytes, Eosinophils, Basophils and RDW. The result
// for each parameter is left blank for lab staff to enter. Each
// patient test can be printed separately, and ALL tests for one
// patient can be printed together on ONE A4 page (full lab report),
// from here and from Reception.
export default async function LabPage() {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  const orders = await prisma.labOrder.findMany({
    orderBy: { id: "asc" },
    include: { visit: { include: { patient: true, doctor: true } }, labTest: true, results: { orderBy: { id: "asc" } } },
  });
  const pending = orders.filter((o) => o.status === "PENDING");
  const done = orders.filter((o) => o.status === "COMPLETED");
  const labTests = await prisma.labTest.findMany({ orderBy: { category: "asc" } });
  const direct = await prisma.directSale.findMany({ where: { kind: "LAB" }, orderBy: { createdAt: "desc" }, take: 10, include: { patient: true } });
  // Completed tests grouped by visit, for the combined A4 report.
  const doneByVisit = new Map<number, typeof done>();
  for (const o of done) {
    const list = doneByVisit.get(o.visitId) || [];
    list.push(o);
    doneByVisit.set(o.visitId, list);
  }
  return (
    <div className="space-y-4">
      <HmsNav role={session.role} />
      <h1 className="text-2xl font-extrabold text-amc-navy">Laboratory</h1>
      <p className="text-sm text-slate-600">Enter the result for each part of every test. When all the tests for a visit are complete, the patient moves to Billing on their own. You can also run a test directly, without a doctor. See below. Print one test on its own, or all of a patient&apos;s tests together on one A4 page.</p>

      {/* Direct lab, no doctor referral */}
      <form action="/api/lab/direct-sale" method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold">Direct lab test — no doctor needed</h2>
        <p className="text-sm text-slate-600">Enter the patient&apos;s details, choose the tests, and print the lab receipt. The test is added to the patient&apos;s record with the date and time, and every member of staff can see it.</p>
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
          <h2 className="font-bold mb-2">Direct lab tests (no doctor)</h2>
          {direct.map((s) => {
            const items = JSON.parse(s.items || "[]") as { name: string; price: number; result: string; params?: { name: string; unit: string; range: string; result: string }[] }[];
            return (
              <div key={s.id} className="border-b py-2 text-sm">
                <div className="flex justify-between"><span><b>{s.patient.name}</b> — {s.createdAt.toLocaleString()} — {pkr(s.total)} — {s.paid ? "Paid" : "Unpaid"}</span><Link href={`/direct/${s.id}`} className="text-amc-dark font-bold underline">Print receipt / report</Link></div>
                {items.map((it, idx) => (
                  <form key={idx} action="/api/lab/save-direct-result" method="post" className="mt-2 space-y-1 border rounded-lg p-2 bg-slate-50">
                    <input type="hidden" name="saleId" value={s.id} /><input type="hidden" name="index" value={idx} />
                    <div className="font-bold">{it.name}{it.result ? `: ${it.result}` : ""}</div>
                    {it.params && it.params.length > 0 ? (
                      <div className="grid md:grid-cols-2 gap-2">
                        {it.params.map((prm, j) => (
                          <label key={j} className="text-xs block">{prm.name} <span className="text-slate-500">(Normal: {prm.range}{prm.unit ? ` ${prm.unit}` : ""})</span>
                            <input name={`param_${idx}_${j}`} defaultValue={prm.result || ""} placeholder="Enter result" className="w-full border rounded p-1.5 bg-white" />
                          </label>
                        ))}
                      </div>
                    ) : (
                      <input name="result" defaultValue={it.result || ""} placeholder="Enter result" className="border rounded p-1.5 w-full bg-white" />
                    )}
                    <button className="text-amc-dark font-bold text-sm">Save result</button>
                  </form>
                ))}
                {!s.paid && <form action="/api/direct/mark-paid" method="post" className="mt-1"><input type="hidden" name="saleId" value={s.id} /><button className="text-amc-dark font-bold text-sm">Mark paid</button></form>}
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Pending tests ({pending.length})</h2>
        {pending.length === 0 && <p className="text-sm text-slate-500">No tests are waiting.</p>}
        {pending.map((o) => (
          <form key={o.id} action="/api/lab/save-result" method="post" className="border-b py-3 space-y-2">
            <input type="hidden" name="orderId" value={o.id} />
            <div className="font-bold">{o.visit.patient.name} - {o.labTest.name}</div>
            <div className="text-sm text-slate-600">Doctor: {o.visit.doctor.name} &middot; Normal range: {o.labTest.normalRange || "-"} &middot; Visit #{o.visitId}</div>
            {o.results.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-2">
                {o.results.map((r) => (
                  <label key={r.id} className="text-sm block">{r.parameter} <span className="text-slate-500">(Normal: {r.normalRange}{r.unit ? ` ${r.unit}` : ""})</span>
                    <input name={`param_${r.id}`} placeholder="Enter result" className="w-full border rounded p-2" />
                  </label>
                ))}
              </div>
            ) : null}
            <div className="flex gap-2">
              <input name="result" required={o.results.length === 0} placeholder={o.results.length > 0 ? "Overall result / note (optional)" : "Enter result, e.g. Hb 13.2 g/dL - normal"} className="flex-1 border rounded p-2" />
              <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Save result</button>
            </div>
          </form>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Completed tests</h2>
        {done.length === 0 ? <p className="text-sm text-slate-500">No completed tests yet.</p> : (
          <div className="space-y-3">
            {Array.from(doneByVisit.entries()).map(([visitId, list]) => (
              <div key={visitId} className="border-b pb-2">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span><b>{list[0].visit.patient.name}</b> — Visit #{visitId} — {list.length} test{list.length === 1 ? "" : "s"}</span>
                  <span className="flex gap-3">
                    <Link href={`/lab-report/${visitId}`} className="text-amc-dark font-bold underline">Print full report (all tests, one A4 page)</Link>
                  </span>
                </div>
                <ul className="text-sm space-y-1 mt-1">
                  {list.map((o) => (
                    <li key={o.id} className="py-1">
                      {o.visit.patient.name} - {o.labTest.name}: <b>{o.result || o.results.map((r) => `${r.parameter}: ${r.result || "—"}`).join("; ")}</b>
                      {" "}<Link href={`/lab-report/${visitId}?test=${o.id}`} className="text-amc-dark underline">Print this test alone</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
