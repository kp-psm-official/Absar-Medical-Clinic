import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createBill } from "@/lib/actions";
import { pkr, PAYMENT_METHODS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const visits = await prisma.visit.findMany({
    where: { status: "BILLING" },
    orderBy: { createdAt: "asc" },
    include: { patient: true, doctor: true, prescriptions: { include: { medicine: true } }, labOrders: { include: { labTest: true } }, bill: true },
  });
  const paid = await prisma.bill.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { visit: { include: { patient: true } } },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Billing - Reception</h1>
      <p className="text-sm text-slate-600">One bill per visit: registration fee + consultation fee + lab charges + medicines, minus discount. Take payment, then the patient goes to Pharmacy.</p>
      {visits.length === 0 && <div className="bg-white rounded-xl p-4 shadow">No patients waiting for billing.</div>}
      {visits.map((v) => {
        const labTotal = v.labOrders.reduce((s, o) => s + o.price, 0);
        const medTotal = v.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
        const subtotal = v.registrationFee + v.consultationFee + labTotal + medTotal;
        return (
          <div key={v.id} className="bg-white rounded-xl p-4 shadow space-y-2">
            <div className="font-extrabold text-lg">{v.patient.name} - {v.doctor.name}</div>
            <div className="text-sm">Diagnosis: {v.diagnosis || "-"} &middot; Visit #{v.id}</div>
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b"><td className="py-1">Registration fee</td><td className="text-right">{pkr(v.registrationFee)}</td></tr>
                <tr className="border-b"><td className="py-1">Consultation fee ({v.doctor.name})</td><td className="text-right">{pkr(v.consultationFee)}</td></tr>
                {v.labOrders.map((o) => (
                  <tr key={o.id} className="border-b"><td className="py-1">Lab: {o.labTest.name}</td><td className="text-right">{pkr(o.price)}</td></tr>
                ))}
                {v.prescriptions.map((p) => (
                  <tr key={p.id} className="border-b"><td className="py-1">Medicine: {p.medicine.brandName} x {p.qty}</td><td className="text-right">{pkr(p.price * p.qty)}</td></tr>
                ))}
                <tr className="font-bold"><td className="py-1">Subtotal</td><td className="text-right">{pkr(subtotal)}</td></tr>
              </tbody>
            </table>
            <form action={createBill} className="flex flex-wrap gap-2 items-end">
              <input type="hidden" name="visitId" value={v.id} />
              <label className="text-sm">Discount (PKR)
                <input name="discount" type="number" defaultValue={0} min={0} className="block border rounded p-2 w-32" />
              </label>
              <label className="text-sm">Payment method
                <select name="paymentMethod" className="block border rounded p-2">
                  {PAYMENT_METHODS.map((m) => (<option key={m}>{m}</option>))}
                </select>
              </label>
              <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Make bill &amp; print receipt</button>
            </form>
          </div>
        );
      })}
      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Recent bills</h2>
        {paid.length === 0 ? <p className="text-sm text-slate-500">No bills yet.</p> : (
          <ul className="text-sm space-y-1">
            {paid.map((b) => (
              <li key={b.id} className="flex justify-between border-b py-1">
                <span>Bill #{b.id} - {b.visit.patient.name}</span>
                <span><Link href={`/billing/${b.id}`} className="text-amc-dark font-bold underline">View receipt</Link> &middot; {pkr(b.total)} &middot; {b.paid ? "Paid" : "Unpaid"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
