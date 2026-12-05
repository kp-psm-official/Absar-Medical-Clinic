import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { takePayment } from "@/lib/actions";
import { pkr } from "@/lib/utils";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params }: { params: { id: string } }) {
  const bill = await prisma.bill.findUnique({
    where: { id: parseInt(params.id, 10) },
    include: {
      visit: {
        include: {
          patient: true,
          doctor: true,
          prescriptions: { include: { medicine: true } },
          labOrders: { include: { labTest: true } },
        },
      },
    },
  });
  if (!bill) return notFound();
  const v = bill.visit;
  const labTotal = v.labOrders.reduce((s, o) => s + o.price, 0);
  const medTotal = v.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);

  return (
    <div className="space-y-4">
      <div className="no-print flex gap-2">
        <PrintButton />
        <a href="/billing" className="bg-slate-200 px-4 py-2 rounded-lg font-bold">Back to Billing</a>
        <span className="text-sm text-slate-600 self-center">Use browser print. For thermal 80mm, set paper size in the print dialog; for A4, use default.</span>
      </div>

      {/* Printable receipt - also used on thermal printers via browser print */}
      <div className="print-area bg-white rounded-xl p-4 shadow max-w-xl mx-auto">
        <div className="text-center border-b pb-3">
          <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC" width={240} height={72} className="mx-auto" />
          <div className="font-extrabold text-xl text-amc-navy mt-2">ABSAR MEDICAL CLINIC (AMC)</div>
          <div className="text-xs tracking-widest text-amc-dark font-bold">YOUR HEALTH, OUR PRIORITY</div>
          <div className="text-sm mt-1">Receipt / Bill #{bill.id} &middot; Visit #{v.id}</div>
          <div className="text-sm">{bill.createdAt.toLocaleString()}</div>
        </div>
        <div className="text-sm py-2 border-b">
          <div>Patient: <b>{v.patient.name}</b></div>
          <div>Father: {v.patient.fatherName} &middot; Phone: {v.patient.phone}</div>
          <div>CNIC: {v.patient.cnic || "-"}</div>
          <div>Doctor: {v.doctor.name} ({v.doctor.department})</div>
          <div>Diagnosis: {v.diagnosis || "-"}</div>
        </div>
        <table className="w-full text-sm my-2">
          <thead>
            <tr className="border-b text-left"><th className="py-1">Item</th><th className="py-1 text-center">Qty</th><th className="py-1 text-right">Amount</th></tr>
          </thead>
          <tbody>
            <tr className="border-b"><td className="py-1">Registration fee</td><td className="text-center">1</td><td className="text-right">{pkr(v.registrationFee)}</td></tr>
            <tr className="border-b"><td className="py-1">Consultation fee</td><td className="text-center">1</td><td className="text-right">{pkr(v.consultationFee)}</td></tr>
            {v.labOrders.map((o) => (
              <tr key={o.id} className="border-b"><td className="py-1">Lab: {o.labTest.name}</td><td className="text-center">1</td><td className="text-right">{pkr(o.price)}</td></tr>
            ))}
            {v.prescriptions.map((p) => (
              <tr key={p.id} className="border-b"><td className="py-1">Medicine: {p.medicine.brandName} ({p.medicine.generic})</td><td className="text-center">{p.qty}</td><td className="text-right">{pkr(p.price * p.qty)}</td></tr>
            ))}
            <tr className="border-b"><td className="py-1">Lab subtotal</td><td></td><td className="text-right">{pkr(labTotal)}</td></tr>
            <tr className="border-b"><td className="py-1">Medicines subtotal</td><td></td><td className="text-right">{pkr(medTotal)}</td></tr>
            {bill.discount > 0 && <tr className="border-b"><td className="py-1">Discount</td><td></td><td className="text-right">- {pkr(bill.discount)}</td></tr>}
            <tr className="font-extrabold text-base"><td className="py-1">TOTAL</td><td></td><td className="text-right">{pkr(bill.total)}</td></tr>
          </tbody>
        </table>
        <div className="text-sm">Payment method: <b>{bill.paymentMethod}</b> &middot; Status: <b>{bill.paid ? "PAID" : "UNPAID"}</b></div>
        <div className="text-center text-xs text-slate-500 mt-3">Thank you. Please collect your medicines from Pharmacy after payment.<br />ABSAR MEDICAL CLINIC (AMC)</div>
      </div>

      {!bill.paid && (
        <form action={takePayment} className="no-print bg-white rounded-xl p-4 shadow text-center">
          <input type="hidden" name="billId" value={bill.id} />
          <p className="text-sm mb-2">Take payment of <b>{pkr(bill.total)}</b> by {bill.paymentMethod}, then the patient goes to Pharmacy.</p>
          <button className="bg-amc-green text-white px-6 py-2 rounded-lg font-bold">Take payment - {pkr(bill.total)}</button>
        </form>
      )}
      {bill.paid && (
        <div className="no-print bg-emerald-100 text-emerald-900 rounded-xl p-4 text-center font-bold">Paid. Patient is now at Pharmacy.</div>
      )}
    </div>
  );
}
