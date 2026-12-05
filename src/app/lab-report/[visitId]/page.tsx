import Link from "next/link";
import AmcLogo from "@/components/AmcLogo";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/session";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

// Combined patient lab report — ALL tests for one patient printed
// together on ONE A4 page (0.3 inch margin), from Reception and from
// Laboratory. ?test=<orderId> prints a single test alone instead.
// Every test shows ALL of its parameters with normal ranges (Pakistani
// standard), each result entered by lab staff — blank where not entered.
export default async function LabReportPage({
  params,
  searchParams,
}: {
  params: { visitId: string };
  searchParams: { test?: string };
}) {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  const visitId = parseInt(params.visitId, 10);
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
  const completed = orders.filter((o) => o.status === "COMPLETED");

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2">
        <PrintButton />
        <Link href="/lab" className="bg-slate-200 px-4 py-2 rounded-lg font-bold">Back to Laboratory</Link>
        <Link href="/reception" className="bg-slate-200 px-4 py-2 rounded-lg font-bold">Back to Reception</Link>
        <span className="text-sm text-slate-600 self-center">A4 lab report, 0.3 inch margin. Print from the browser print dialog.</span>
      </div>

      <div className="print-area bg-white rounded-xl p-4 shadow max-w-3xl mx-auto">
        <div className="flex justify-between items-start border-b pb-3">
          <div className="text-center flex-1">
            <AmcLogo animated={false} className="h-16 w-auto mx-auto" />
            <div className="font-extrabold text-xl text-amc-navy mt-2">ABSAR MEDICAL CLINIC (AMC)</div>
            <div className="text-sm mt-1 font-bold">Laboratory Report — Visit #{visit.id}</div>
            <div className="text-sm">{new Date().toLocaleString()}</div>
          </div>
        </div>
        <div className="text-sm py-2 border-b">
          <div>Patient: <b>{visit.patient.name}</b></div>
          <div>Father: {visit.patient.fatherName} &middot; Phone: {visit.patient.phone}</div>
          <div>CNIC: {visit.patient.cnic || "-"} &middot; Age: {visit.patient.age} &middot; {visit.patient.gender}</div>
          <div>Doctor: {visit.doctor.name} ({visit.doctor.department})</div>
          <div>Diagnosis: {visit.diagnosis || "-"}</div>
        </div>

        {orders.map((o) => (
          <div key={o.id} className="my-3">
            <h2 className="font-extrabold text-base text-amc-navy">{o.labTest.name} <span className="text-xs font-normal text-slate-500">{o.status === "COMPLETED" ? "— Completed" : "— Pending"}</span></h2>
            {o.results.length > 0 ? (
              <table className="w-full text-sm my-1">
                <thead><tr className="border-b text-left"><th className="py-1">Parameter</th><th className="py-1">Result</th><th className="py-1">Unit</th><th className="py-1">Normal Range</th></tr></thead>
                <tbody>
                  {o.results.map((r) => (
                    <tr key={r.id} className="border-b">
                      <td className="py-1 font-semibold">{r.parameter}</td>
                      <td className="py-1 font-bold">{r.result || "—"}</td>
                      <td className="py-1">{r.unit || "—"}</td>
                      <td className="py-1">{r.normalRange || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm my-1">Result: <b>{o.result || "—"}</b>{o.labTest.normalRange ? ` (Normal range: ${o.labTest.normalRange})` : ""}</p>
            )}
          </div>
        ))}

        <div className="text-center text-xs text-slate-500 mt-4 border-t pt-3">
          {completed.length === orders.length
            ? "All tests complete."
            : `${completed.length} of ${orders.length} tests complete. Pending results will be added when ready.`}
          <br />ABSAR MEDICAL CLINIC (AMC) — Rustam, Mardan. This report was prepared by the AMC Laboratory.
        </div>
      </div>
    </div>
  );
}
