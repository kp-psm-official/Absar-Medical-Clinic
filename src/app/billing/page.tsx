import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr, PAYMENT_METHODS } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

// Billing + Reception in one portal when Admin grants access.
// Recall any paid or unpaid receipt by bill number or patient name.
export default async function BillingPage({ searchParams }: { searchParams: { q?: string } }) {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  const q = (searchParams.q || "").trim();
  const visits = await prisma.visit.findMany({
    where: { status: "BILLING" },
    orderBy: { createdAt: "asc" },
    include: { patient: true, doctor: true, prescriptions: { include: { medicine: true } }, labOrders: { include: { labTest: true } }, bill: true },
  });
  const recalled = q
    ? await prisma.bill.findMany({
        where: {
          OR: [
            { id: isNaN(parseInt(q, 10)) ? -1 : parseInt(q, 10) },
            { visit: { patient: { name: { contains: q, mode: "insensitive" } } } },
            { visit: { patient: { phone: { contains: q } } } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { visit: { include: { patient: true, doctor: true } } },
      })
    : await prisma.bill.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { visit: { include: { patient: true } } } });
  return (
    <div className="space-y-4">
      <HmsNav role={session.role} />
      <h1 className="text-2xl font-extrabold text-amc-navy">Billing - Reception</h1>
      <p className="text-sm text-slate-600">One bill for each visit: registration fee, consultation fee, lab charges and medicines, less any discount or concession. Take the payment, then the patient collects their medicines from the Pharmacy. Admin and doctors can recall any receipt below and edit it.</p>

      <form className="bg-white rounded-xl p-4 shadow flex gap-2">
        <input name="q" defaultValue={q} placeholder="Recall a receipt — bill number, patient name or phone" className="flex-1 border rounded p-2" />
        <button className="bg-amc-navy text-white px-4 rounded font-bold">Recall receipt</button>
      </form>

      {visits.length === 0 && <div className="bg-white rounded-xl p-4 shadow">No patients are waiting for billing right now.</div>}
      {visits.map((v) => {
        const labTotal = v.labOrders.reduce((s, o) => s + o.price, 0);
        const medTotal = v.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
        const subtotal = v.registrationFee + v.consultationFee + labTotal + medTotal;
        return (
          <div key={v.id} className="bg-white rounded-xl p-4 shadow space-y-2">
            <div className="font-extrabold text-lg">{v.patient.name} - {v.doctor.name}</div>
            <div className="text-sm">Diagnosis: {v.diagnosis || "-"} &middot; Visit #{v.id}</div>
            {v.concessionAdvice > 0 && <div className="bg-amber-100 text-amber-900 p-2 rounded text-sm font-bold">Doctor advised concession: {pkr(v.concessionAdvice)}{v.concessionNote ? ` — ${v.concessionNote}` : ""}. Reception can apply it as the discount below.</div>}
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b"><td className="py-1">Registration fee</td><td className="text-right">{pkr(v.registrationFee)}</td></tr>
                <tr className="border-b"><td className="py-1">Consultation fee ({v.doctor.name})</td><td className="text-right">{pkr(v.consultationFee)}</td></tr>
                {v.labOrders.map((o) => (<tr key={o.id} className="border-b"><td className="py-1">Lab: {o.labTest.name}</td><td className="text-right">{pkr(o.price)}</td></tr>))}
                {v.prescriptions.map((p) => (<tr key={p.id} className="border-b"><td className="py-1">Medicine: {p.medicine.brandName} x {p.qty} {p.unit === "BOX" ? "box" : "tablets"}</td><td className="text-right">{pkr(p.price * p.qty)}</td></tr>))}
                <tr className="font-bold"><td className="py-1">Subtotal</td><td className="text-right">{pkr(subtotal)}</td></tr>
              </tbody>
            </table>
            <form action="/api/billing/create" method="post" className="flex flex-wrap gap-2 items-end">
              <input type="hidden" name="visitId" value={v.id} />
              <label className="text-sm">Discount / concession (PKR)
                <input name="discount" type="number" defaultValue={v.concessionAdvice || 0} min={0} className="block border rounded p-2 w-32" />
              </label>
              <label className="text-sm">Payment method
                <select name="paymentMethod" className="block border rounded p-2">{PAYMENT_METHODS.map((m) => (<option key={m}>{m}</option>))}</select>
              </label>
              <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Make bill &amp; print receipt</button>
            </form>
          </div>
        );
      })}
      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">{q ? `Recalled receipts for “${q}”` : "Recent bills — open one to recall, edit and reprint it"}</h2>
        {recalled.length === 0 ? <p className="text-sm text-slate-500">No bills found.</p> : (
          <ul className="text-sm space-y-1">
            {recalled.map((b) => (
              <li key={b.id} className="flex justify-between border-b py-1">
                <span>Bill #{b.id} - {b.visit.patient.name}</span>
                <span><Link href={`/billing/${b.id}`} className="text-amc-dark font-bold underline">Recall / edit receipt</Link> &middot; {pkr(b.total)} &middot; {b.paid ? "Paid" : "Unpaid"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
