import Link from "next/link";
import AmcLogo from "@/components/AmcLogo";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveStaffRecord, hasAnyPermission, hasPermission } from "@/lib/session";
import { evaluateLabResult } from "@/lib/lab-range";
import { LAB_ORDER_STATUS_LABELS } from "@/lib/workflow";
import PrintButton from "@/components/PrintButton";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

export default async function LabReportPage({
  params,
  searchParams,
}: {
  params: { visitId: string };
  searchParams: { test?: string };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!hasAnyPermission(staff, ["LAB_PROCESS", "LAB_VERIFY", "PATIENT_SEARCH_CLINICAL", "PATIENT_SEARCH_RECEPTION"])) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Laboratory Report Print"
        allowedRolesText="Super Administrator, Doctor, Laboratory Staff, or Receptionist"
      />
    );
  }

  const visitId = parseInt(params.visitId, 10);
  if (!visitId) return notFound();

  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: {
      patient: true,
      doctor: true,
      labOrders: {
        include: { labTest: true, results: { orderBy: { id: "asc" } } },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!visit) return notFound();

  const singleId = searchParams.test ? parseInt(searchParams.test, 10) : null;
  const orders = singleId ? visit.labOrders.filter((o) => o.id === singleId) : visit.labOrders;
  if (orders.length === 0) return notFound();

  const isReleased = (s: string) => s === "RELEASED" || s === "VERIFIED" || s === "COMPLETED";
  const completed = orders.filter((o) => isReleased(o.status));
  const showClinicalDiagnosis = hasAnyPermission(staff, ["PATIENT_SEARCH_CLINICAL", "LAB_PROCESS", "LAB_VERIFY"]);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2">
        <PrintButton />
        {hasAnyPermission(staff, ["LAB_PROCESS", "LAB_VERIFY"]) && (
          <Link href="/lab" className="bg-slate-200 px-4 py-2 rounded-lg font-bold text-sm">
            Back to Laboratory
          </Link>
        )}
        {hasPermission(staff, "PATIENT_SEARCH_RECEPTION") && (
          <Link href="/reception" className="bg-slate-200 px-4 py-2 rounded-lg font-bold text-sm">
            Back to Reception
          </Link>
        )}
        {hasPermission(staff, "CONSULTATION_WRITE") && (
          <Link href="/doctor" className="bg-slate-200 px-4 py-2 rounded-lg font-bold text-sm">
            Back to Doctor
          </Link>
        )}
        <span className="text-xs text-slate-600 self-center">A4 lab report, 0.3 inch margin.</span>
      </div>

      <div className="print-area bg-white rounded-xl p-4 shadow max-w-3xl mx-auto">
        <div className="flex justify-between items-start border-b pb-3">
          <div className="text-center flex-1">
            <AmcLogo animated={false} className="h-16 w-auto mx-auto" />
            <div className="font-extrabold text-xl text-amc-navy mt-2">ABSAR MEDICAL CLINIC (AMC)</div>
            <div className="text-sm mt-1 font-bold">Laboratory Report &mdash; Visit #{visit.id}</div>
            <div className="text-sm">{new Date().toLocaleString()}</div>
          </div>
        </div>
        <div className="text-sm py-2 border-b">
          <div>Patient: <b>{visit.patient.name}</b></div>
          <div>Father: {visit.patient.fatherName || "-"} &middot; Phone: {visit.patient.phone}</div>
          <div>CNIC: {visit.patient.cnic || "-"} &middot; Age: {visit.patient.age} &middot; {visit.patient.gender}</div>
          <div>Referring Doctor: {visit.doctor.name} ({visit.doctor.department})</div>
          {showClinicalDiagnosis && visit.diagnosis && <div>Clinical Diagnosis: {visit.diagnosis}</div>}
        </div>

        {orders.map((o) => (
          <div key={o.id} className="my-3 border-b pb-2">
            <h2 className="font-extrabold text-base text-amc-navy">
              {o.labTest.name}{" "}
              <span className="text-xs font-normal text-slate-500">
                &mdash; {LAB_ORDER_STATUS_LABELS[o.status] || o.status}
                {o.sampleId ? ` · Sample ${o.sampleId} (${o.sampleType || "Specimen"})` : ""}
              </span>
            </h2>
            {o.results.length > 0 ? (
              <table className="w-full text-sm my-1">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-1">Parameter</th>
                    <th className="py-1">Result</th>
                    <th className="py-1">Status</th>
                    <th className="py-1">Unit</th>
                    <th className="py-1">Normal Range</th>
                  </tr>
                </thead>
                <tbody>
                  {o.results.map((r) => {
                    const ev = evaluateLabResult(r.result, r.normalRange, visit.patient.gender);
                    return (
                      <tr key={r.id} className="border-b">
                        <td className="py-1 font-semibold">{r.parameter}</td>
                        <td className={ev.isAbnormal ? "py-1 font-extrabold text-black" : "py-1 font-normal"}>
                          {r.result || "—"}
                        </td>
                        <td className={`py-1 text-xs ${ev.isAbnormal ? "font-extrabold text-red-700" : "text-slate-600"}`}>
                          {ev.label || "—"}
                        </td>
                        <td className="py-1">{r.unit || "—"}</td>
                        <td className="py-1">{r.normalRange || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              (() => {
                const ev = evaluateLabResult(o.result, o.labTest.normalRange, visit.patient.gender);
                return (
                  <p className="text-sm my-1">
                    Result:{" "}
                    <span className={ev.isAbnormal ? "font-extrabold text-black" : "font-normal"}>
                      {o.result || "—"}
                    </span>
                    {ev.label ? (
                      <span className={`ml-2 text-xs ${ev.isAbnormal ? "font-extrabold text-red-700" : "text-slate-600"}`}>
                        [{ev.label}]
                      </span>
                    ) : null}
                    {o.labTest.normalRange ? ` (Normal range: ${o.labTest.normalRange})` : ""}
                  </p>
                );
              })()
            )}
            {o.observations && <p className="text-xs text-slate-600">Observations: {o.observations}</p>}
            {o.verifiedAt && (
              <p className="text-xs text-emerald-800 font-semibold mt-0.5">
                Verified &amp; Released: {o.verifiedAt.toLocaleString()}
              </p>
            )}
          </div>
        ))}

        <div className="text-center text-xs text-slate-500 mt-4 border-t pt-3">
          {completed.length === orders.length
            ? "All ordered tests verified and complete."
            : `${completed.length} of ${orders.length} tests verified and complete. Pending tests will be updated once verified.`}
          <br />
          ABSAR MEDICAL CLINIC (AMC) &mdash; Shereen Khan Chowk, Rustam, District Mardan. Prepared by AMC Laboratory.
        </div>
      </div>
    </div>
  );
}
