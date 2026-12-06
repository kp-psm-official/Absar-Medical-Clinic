import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { getActiveStaffRecord, hasPermission } from "@/lib/session";
import { canAccessPortal } from "@/lib/rbac";
import { LAB_ORDER_STATUS_LABELS } from "@/lib/workflow";
import { evaluateLabResult } from "@/lib/lab-range";
import LabTestSelector from "@/components/LabTestSelector";
import HmsNav from "@/components/HmsNav";
import DeptNotifications from "@/components/DeptNotifications";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

export default async function LabPage({
  searchParams,
}: {
  searchParams: { q?: string; released?: string; corrected?: string; error?: string };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!canAccessPortal(staff, "lab")) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Laboratory Portal"
        allowedRolesText="Super Administrator, Laboratory Staff, or Doctor"
      />
    );
  }

  const canProcess = hasPermission(staff, "LAB_PROCESS");
  const canVerify = hasPermission(staff, "LAB_VERIFY");
  const canCorrect = hasPermission(staff, "LAB_CORRECT");

  const q = (searchParams.q || "").trim().toLowerCase();
  const [rawOrders, labTests, rawDirect] = await Promise.all([
    prisma.labOrder.findMany({
      orderBy: { id: "asc" },
      include: {
        visit: { include: { patient: true, doctor: true } },
        labTest: true,
        results: { orderBy: { id: "asc" } },
      },
    }),
    prisma.labTest.findMany({ orderBy: { category: "asc" } }),
    prisma.directSale.findMany({
      where: { kind: "LAB" },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { patient: true },
    }),
  ]);

  const orders = q
    ? rawOrders.filter(
        (o) =>
          o.labTest.name.toLowerCase().includes(q) ||
          o.labTest.category.toLowerCase().includes(q) ||
          o.visit.patient.name.toLowerCase().includes(q) ||
          o.visit.patient.phone.includes(q) ||
          (o.sampleId || "").toLowerCase().includes(q)
      )
    : rawOrders;

  const direct = q
    ? rawDirect.filter(
        (s) =>
          s.patient.name.toLowerCase().includes(q) ||
          s.patient.phone.includes(q) ||
          s.items.toLowerCase().includes(q)
      )
    : rawDirect;

  const toCollect = orders.filter((o) => o.status === "PENDING" || o.status === "ORDERED");
  const inProcessing = orders.filter((o) => o.status === "SAMPLE_COLLECTED" || o.status === "PROCESSING");
  const awaitingVerify = orders.filter((o) => o.status === "AWAITING_VERIFICATION");
  const released = orders.filter((o) => o.status === "RELEASED" || o.status === "VERIFIED" || o.status === "COMPLETED");
  const rejected = orders.filter((o) => o.status === "REJECTED").slice(-10).reverse();

  const doneByVisit = new Map<number, typeof released>();
  for (const o of released) {
    const list = doneByVisit.get(o.visitId) || [];
    list.push(o);
    doneByVisit.set(o.visitId, list);
  }

  return (
    <div className="space-y-5">
      <HmsNav staff={staff} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-amc-navy">Laboratory Department</h1>
          <p className="text-sm text-slate-600">
            Sample collection &amp; rejection, result entry, supervisor verification &amp; release to doctors, audited corrections, and walk-in lab counter.
          </p>
        </div>
        <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">
          Verify / Release Authority:{" "}
          <span className={canVerify ? "text-emerald-700 font-bold" : "text-amber-700 font-bold"}>
            {canVerify ? "Authorized" : "Technician Only (Supervisor required to release)"}
          </span>
        </div>
      </div>

      <DeptNotifications dept="LAB" backPath="/lab" />

      <form className="bg-white rounded-xl p-3 shadow flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={searchParams.q || ""}
          placeholder="Search lab queue & reports by patient name, phone, test name, or sample ID…"
          className="flex-1 min-w-[220px] border rounded-lg px-3 py-2 text-sm"
        />
        <button className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-sm">
          Search Lab Tests / Queue
        </button>
        {searchParams.q && (
          <Link href="/lab" className="border border-slate-300 px-3 py-2 rounded-lg text-sm font-bold text-slate-600">
            Clear
          </Link>
        )}
      </form>

      {searchParams.released && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Lab result verified and released. Doctor notified when all visit tests are complete.
        </div>
      )}
      {searchParams.corrected && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Audited post-release correction saved.
        </div>
      )}
      {searchParams.error === "correction-reason-required" && (
        <div className="bg-red-100 border border-red-300 text-red-900 p-3 rounded-lg font-bold text-sm">
          A written correction reason is mandatory to amend verified or released lab results.
        </div>
      )}
      {searchParams.error === "no-test" && (
        <div className="bg-amber-100 border border-amber-300 text-amber-900 p-3 rounded-lg font-bold text-sm">
          Please select at least one laboratory test for a direct lab receipt.
        </div>
      )}

      {/* Stage Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-amber-950">{toCollect.length}</div>
          <div className="text-xs font-bold text-amber-900">1. Ordered / Sample Collection</div>
        </div>
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-sky-950">{inProcessing.length}</div>
          <div className="text-xs font-bold text-sky-900">2. Processing / Result Entry</div>
        </div>
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-indigo-950">{awaitingVerify.length}</div>
          <div className="text-xs font-bold text-indigo-900">3. Awaiting Verification</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-emerald-950">{released.length}</div>
          <div className="text-xs font-bold text-emerald-900">4. Verified &amp; Released</div>
        </div>
      </div>

      {/* Stage 1: Sample Collection Queue */}
      <div className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-amc-navy">1. Ordered Tests — Sample Collection / Rejection ({toCollect.length})</h2>
        {toCollect.length === 0 ? (
          <p className="text-sm text-slate-500">No newly ordered tests waiting for sample collection.</p>
        ) : (
          <div className="space-y-3">
            {toCollect.map((o) => (
              <div key={o.id} className="border rounded-lg p-3 bg-slate-50 space-y-2">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <div>
                    <span className="font-bold text-amc-navy">Order #{o.id}: {o.labTest.name}</span>{" "}
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${o.priority === "URGENT" ? "bg-red-100 text-red-900" : "bg-slate-200 text-slate-700"}`}>
                      {o.priority}
                    </span>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Patient: <b>{o.visit.patient.name}</b> ({o.visit.patient.phone}) &middot; Visit #{o.visitId} &middot; Doctor: {o.visit.doctor.name}
                    </div>
                    {o.clinicalNotes && <div className="text-xs text-slate-700 mt-0.5">Clinical note: {o.clinicalNotes}</div>}
                  </div>
                </div>
                {canProcess && (
                  <div className="flex flex-wrap gap-2 items-center pt-1">
                    <form action="/api/lab/collect-sample" method="post" className="flex flex-wrap gap-1.5 items-center">
                      <input type="hidden" name="orderId" value={o.id} />
                      <input name="sampleId" placeholder={`Sample ID (auto SMP-${o.id})`} className="border rounded px-2 py-1 text-xs bg-white w-44" />
                      <select name="sampleType" defaultValue="Blood" className="border rounded px-2 py-1 text-xs bg-white">
                        <option>Blood</option>
                        <option>Urine</option>
                        <option>Stool</option>
                        <option>Swab</option>
                        <option>Sputum</option>
                        <option>Other</option>
                      </select>
                      <button className="bg-amc-green text-white px-3 py-1 rounded text-xs font-bold">
                        Collect Sample
                      </button>
                    </form>
                    <form action="/api/lab/reject-sample" method="post" className="flex flex-wrap gap-1.5 items-center ml-auto">
                      <input type="hidden" name="orderId" value={o.id} />
                      <input name="rejectionReason" required placeholder="Reject reason (e.g. hemolyzed)" className="border rounded px-2 py-1 text-xs bg-white w-48" />
                      <button className="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold">
                        Reject Sample
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stage 2: Sample Collected / Processing Result Entry */}
      <div className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-amc-navy">2. Sample Collected &amp; Processing — Result Entry ({inProcessing.length})</h2>
        {inProcessing.length === 0 ? (
          <p className="text-sm text-slate-500">No samples currently in processing.</p>
        ) : (
          <div className="space-y-3">
            {inProcessing.map((o) => (
              <form key={o.id} action="/api/lab/save-result" method="post" className="border rounded-lg p-3 space-y-2">
                <input type="hidden" name="orderId" value={o.id} />
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="font-bold text-amc-navy">
                      {o.visit.patient.name} &mdash; {o.labTest.name}{" "}
                      <span className="text-xs font-normal text-slate-500">({LAB_ORDER_STATUS_LABELS[o.status] || o.status})</span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Visit #{o.visitId} &middot; Doctor: {o.visit.doctor.name} &middot; Sample: {o.sampleId || "-"} ({o.sampleType || "-"}) &middot; Normal range: {o.labTest.normalRange || "-"}
                    </div>
                  </div>
                </div>
                {o.results.length > 0 && (
                  <div className="grid md:grid-cols-2 gap-2">
                    {o.results.map((r) => (
                      <label key={r.id} className="text-xs block">
                        <b>{r.parameter}</b> <span className="text-slate-500">(Normal: {r.normalRange}{r.unit ? ` ${r.unit}` : ""})</span>
                        <input name={`param_${r.id}`} defaultValue={r.result} placeholder="Enter result" className="w-full border rounded p-1.5 text-sm mt-0.5" />
                      </label>
                    ))}
                  </div>
                )}
                <div className="grid md:grid-cols-2 gap-2">
                  <input name="result" defaultValue={o.result} required={o.results.length === 0} placeholder={o.results.length > 0 ? "Summary / overall interpretation (optional)" : "Enter test result *"} className="border rounded p-2 text-sm" />
                  <input name="observations" defaultValue={o.observations} placeholder="Microscopy / lab observations" className="border rounded p-2 text-sm" />
                </div>
                {canProcess && (
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" name="submitAction" value="draft" className="border border-amc-navy text-amc-navy px-3 py-1.5 rounded-lg text-xs font-bold">
                      Save Draft Result
                    </button>
                    <button type="submit" name="submitAction" value="submit" className="bg-amc-green text-white px-4 py-1.5 rounded-lg text-xs font-bold">
                      Submit for Verification
                    </button>
                  </div>
                )}
              </form>
            ))}
          </div>
        )}
      </div>

      {/* Stage 3: Awaiting Supervisor Verification */}
      <div className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-amc-navy">3. Results Awaiting Verification &amp; Release ({awaitingVerify.length})</h2>
        {awaitingVerify.length === 0 ? (
          <p className="text-sm text-slate-500">No results waiting for verification.</p>
        ) : (
          <div className="space-y-3">
            {awaitingVerify.map((o) => (
              <div key={o.id} className="border border-indigo-200 bg-indigo-50/40 rounded-lg p-3 space-y-2 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="font-bold text-amc-navy">
                      {o.visit.patient.name} &mdash; {o.labTest.name} (Visit #{o.visitId})
                    </div>
                    <div className="text-xs text-slate-600">
                      Sample: {o.sampleId || "-"} &middot; Doctor: {o.visit.doctor.name}
                    </div>
                  </div>
                  {canVerify ? (
                    <form action="/api/lab/verify-release" method="post">
                      <input type="hidden" name="orderId" value={o.id} />
                      <button className="bg-amc-green text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition">
                        Verify &amp; Release Report to Doctor
                      </button>
                    </form>
                  ) : (
                    <span className="text-xs font-bold px-2.5 py-1 rounded bg-amber-100 text-amber-900 self-start">
                      Awaiting Authorized Supervisor Verification
                    </span>
                  )}
                </div>
                {o.results.length > 0 ? (
                  <div className="grid sm:grid-cols-3 gap-1 text-xs bg-white border rounded p-2">
                    {o.results.map((r) => {
                      const ev = evaluateLabResult(r.result, r.normalRange, o.visit.patient.gender);
                      return (
                        <div key={r.id}>
                          {r.parameter}:{" "}
                          <span className={ev.isAbnormal ? "font-extrabold text-red-700" : "font-normal"}>
                            {r.result || "—"}
                          </span>{" "}
                          {r.unit} <span className="text-slate-400">({r.normalRange})</span>
                          {ev.label ? (
                            <span className={`ml-1 text-[10px] ${ev.isAbnormal ? "font-extrabold text-red-700" : "text-emerald-700"}`}>
                              [{ev.label}]
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  (() => {
                    const ev = evaluateLabResult(o.result, o.labTest.normalRange, o.visit.patient.gender);
                    return (
                      <div className="text-xs bg-white border rounded p-2">
                        Result:{" "}
                        <span className={ev.isAbnormal ? "font-extrabold text-red-700" : "font-normal"}>
                          {o.result || "—"}
                        </span>
                        {ev.label ? (
                          <span className={`ml-1 text-[10px] ${ev.isAbnormal ? "font-extrabold text-red-700" : "text-emerald-700"}`}>
                            [{ev.label}]
                          </span>
                        ) : null}
                      </div>
                    );
                  })()
                )}
                {o.observations && <div className="text-xs text-slate-700">Observations: {o.observations}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stage 4: Verified & Released Reports + Audited Correction */}
      <div className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-amc-navy">4. Verified &amp; Released Reports (Grouped by Visit for A4 Print)</h2>
        {released.length === 0 ? (
          <p className="text-sm text-slate-500">No verified reports yet.</p>
        ) : (
          <div className="space-y-3">
            {Array.from(doneByVisit.entries()).map(([visitId, list]) => (
              <div key={visitId} className="border-b pb-3 space-y-2">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    <b>{list[0].visit.patient.name}</b> &mdash; Visit #{visitId} &mdash; {list.length} test{list.length === 1 ? "" : "s"}
                  </span>
                  <Link href={`/lab-report/${visitId}`} className="text-amc-dark font-bold underline">
                    Print full A4 report (all tests)
                  </Link>
                </div>
                <div className="space-y-2">
                  {list.map((o) => (
                    <div key={o.id} className="bg-slate-50 rounded-lg p-2.5 text-xs space-y-1.5">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span>
                          <b>{o.labTest.name}</b>: {o.result || o.results.map((r) => `${r.parameter}: ${r.result || "—"}`).join("; ")}
                          {o.verifiedAt ? ` · Verified ${o.verifiedAt.toLocaleString()}` : ""}
                        </span>
                        <Link href={`/lab-report/${visitId}?test=${o.id}`} className="text-amc-dark font-bold underline">
                          Print single test
                        </Link>
                      </div>
                      {canCorrect && (
                        <form action="/api/lab/correct-result" method="post" className="flex flex-wrap gap-1.5 items-center pt-1 border-t">
                          <input type="hidden" name="orderId" value={o.id} />
                          <input name="result" defaultValue={o.result} placeholder="Amended summary result" className="border rounded px-2 py-1 bg-white w-44" />
                          <input name="observations" defaultValue={o.observations} placeholder="Amended observations" className="border rounded px-2 py-1 bg-white w-44" />
                          <input name="reason" required placeholder="Mandatory correction reason *" className="border rounded px-2 py-1 bg-white flex-1 min-w-[180px]" />
                          <button className="bg-amber-600 text-white px-2.5 py-1 rounded font-bold">
                            Audited Correction
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rejected Samples */}
      {rejected.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold text-red-700 text-sm">Recently Rejected Samples ({rejected.length})</h2>
          <ul className="text-xs space-y-1">
            {rejected.map((o) => (
              <li key={o.id} className="border-b py-1">
                <b>{o.visit.patient.name}</b> — {o.labTest.name} (Visit #{o.visitId}): <span className="text-red-700">{o.rejectionReason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Direct Walk-In Lab Counter */}
      {canProcess && (
        <form action="/api/lab/direct-sale" method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold text-amc-navy">Walk-in Direct Lab Test &mdash; No Doctor Referral</h2>
          <p className="text-xs text-slate-600">Enter patient details, select tests, and create a direct lab receipt.</p>
          <div className="grid md:grid-cols-3 gap-2">
            <input name="name" required placeholder="Patient name *" className="border rounded p-2 text-sm" />
            <input name="fatherName" placeholder="Father name" className="border rounded p-2 text-sm" />
            <input name="cnic" placeholder="CNIC" className="border rounded p-2 text-sm" />
            <input name="phone" required placeholder="Phone *" className="border rounded p-2 text-sm" />
            <input name="age" type="number" placeholder="Age" className="border rounded p-2 text-sm" />
            <select name="gender" className="border rounded p-2 text-sm"><option>Male</option><option>Female</option><option>Other</option></select>
          </div>
          <LabTestSelector
            tests={labTests}
            placeholder="Search walk-in lab tests by name or category…"
          />
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm">
            Create direct lab receipt (collect payment at Reception)
          </button>
        </form>
      )}

      {direct.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow">
          <h2 className="font-bold text-amc-navy mb-2">Direct Lab Tests (Walk-In)</h2>
          {direct.map((s) => {
            const items = JSON.parse(s.items || "[]") as {
              name: string;
              price: number;
              result: string;
              params?: { name: string; unit: string; range: string; result: string }[];
            }[];
            return (
              <div key={s.id} className="border-b py-2 text-sm">
                <div className="flex justify-between">
                  <span>
                    <b>{s.patient.name}</b> &mdash; {s.createdAt.toLocaleString()} &mdash; {pkr(s.total)} &mdash; {s.paid ? "Paid" : "Unpaid"}
                  </span>
                  <Link href={`/direct/${s.id}`} className="text-amc-dark font-bold underline">
                    Print receipt / report
                  </Link>
                </div>
                {canProcess &&
                  items.map((it, idx) => (
                    <form key={idx} action="/api/lab/save-direct-result" method="post" className="mt-2 space-y-1 border rounded-lg p-2 bg-slate-50">
                      <input type="hidden" name="saleId" value={s.id} />
                      <input type="hidden" name="index" value={idx} />
                      <div className="font-bold text-xs">{it.name}{it.result ? `: ${it.result}` : ""}</div>
                      {it.params && it.params.length > 0 ? (
                        <div className="grid md:grid-cols-2 gap-2">
                          {it.params.map((prm, j) => (
                            <label key={j} className="text-xs block">
                              {prm.name} <span className="text-slate-500">(Normal: {prm.range}{prm.unit ? ` ${prm.unit}` : ""})</span>
                              <input name={`param_${idx}_${j}`} defaultValue={prm.result || ""} placeholder="Enter result" className="w-full border rounded p-1.5 bg-white" />
                            </label>
                          ))}
                        </div>
                      ) : (
                        <input name="result" defaultValue={it.result || ""} placeholder="Enter result" className="border rounded p-1.5 w-full bg-white text-xs" />
                      )}
                      <button className="text-amc-dark font-bold text-xs">Save direct result</button>
                    </form>
                  ))}
                {!s.paid && (
                  <div className="mt-1 text-xs font-semibold text-amber-800">
                    Unpaid &mdash; patient must complete payment at Reception Billing counter.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
