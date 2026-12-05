import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { takePayment, removePrescriptionItem, removeLabOrder, updateBillDiscount, addMedicineToVisit } from "@/lib/actions";
import { pkr, qrUrl, receiptVerifyText } from "@/lib/utils";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

// A4 receipt, 0.3 inch margin (see @page in globals.css), with a small
// QR code for verification. Admin / Doctor can edit this bill here:
// remove a medicine or test the patient does not want, add a medicine,
// or change the discount — the total recalculates. Works for paid and
// unpaid receipts.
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
  const medicines = await prisma.medicine.findMany({ orderBy: { brandName: "asc" } });
  const labTotal = v.labOrders.reduce((s, o) => s + o.price, 0);
  const medTotal = v.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
  const verifyText = receiptVerifyText("AMC", bill.id, bill.total);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2">
        <PrintButton />
        <a href="/billing" className="bg-slate-200 px-4 py-2 rounded-lg font-bold">Back to Billing</a>
        <span className="text-sm text-slate-600 self-center">A4 receipt, 0.3 inch margin. Print from the browser print dialog.</span>
      </div>

      <div className="print-area bg-white rounded-xl p-4 shadow max-w-3xl mx-auto">
        <div className="flex justify-between items-start border-b pb-3">
          <div className="text-center flex-1">
            <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC" width={240} height={72} className="mx-auto" />
            <div className="font-extrabold text-xl text-amc-navy mt-2">ABSAR MEDICAL CLINIC (AMC)</div>
            <div className="text-xs tracking-widest text-amc-dark font-bold">YOUR HEALTH, OUR PRIORITY</div>
            <div className="text-sm mt-1">Receipt / Bill #{bill.id} &middot; Visit #{v.id}</div>
            <div className="text-sm">{bill.createdAt.toLocaleString()}</div>
          </div>
          <div className="text-center ml-3">
            <Image src={qrUrl(verifyText)} alt="QR code to verify this receipt" width={120} height={120} unoptimized />
            <div className="text-xs text-slate-500">Scan to verify<br />AMC-{bill.id}</div>
          </div>
        </div>
        <div className="text-sm py-2 border-b">
          <div>Patient: <b>{v.patient.name}</b></div>
          <div>Father: {v.patient.fatherName} &middot; Phone: {v.patient.phone}</div>
          <div>CNIC: {v.patient.cnic || "-"} &middot; Age: {v.patient.age} &middot; {v.patient.gender}</div>
          <div>Doctor: {v.doctor.name} ({v.doctor.department})</div>
          <div>Diagnosis: {v.diagnosis || "-"}</div>
          {v.concessionAdvice > 0 && <div>Doctor advised concession: {pkr(v.concessionAdvice)}{v.concessionNote ? ` — ${v.concessionNote}` : ""}</div>}
        </div>
        <table className="w-full text-sm my-2">
          <thead><tr className="border-b text-left"><th className="py-1">Item</th><th className="py-1 text-center">Qty</th><th className="py-1 text-right">Amount</th></tr></thead>
          <tbody>
            <tr className="border-b"><td className="py-1">Registration fee</td><td className="text-center">1</td><td className="text-right">{pkr(v.registrationFee)}</td></tr>
            <tr className="border-b"><td className="py-1">Consultation fee</td><td className="text-center">1</td><td className="text-right">{pkr(v.consultationFee)}</td></tr>
            {v.labOrders.map((o) => (<tr key={o.id} className="border-b"><td className="py-1">Lab: {o.labTest.name}</td><td className="text-center">1</td><td className="text-right">{pkr(o.price)}</td></tr>))}
            {v.prescriptions.map((p) => (<tr key={p.id} className="border-b"><td className="py-1">Medicine: {p.medicine.brandName} ({p.medicine.generic} {p.medicine.strength}) — {p.dosage} {p.duration ? `· ${p.duration}` : ""}</td><td className="text-center">{p.qty} {p.unit === "BOX" ? "box" : "tabs"}</td><td className="text-right">{pkr(p.price * p.qty)}</td></tr>))}
            <tr className="border-b"><td className="py-1">Lab subtotal</td><td></td><td className="text-right">{pkr(labTotal)}</td></tr>
            <tr className="border-b"><td className="py-1">Medicines subtotal</td><td></td><td className="text-right">{pkr(medTotal)}</td></tr>
            {bill.discount > 0 && <tr className="border-b"><td className="py-1">Discount / concession</td><td></td><td className="text-right">- {pkr(bill.discount)}</td></tr>}
            <tr className="font-extrabold text-base"><td className="py-1">TOTAL</td><td></td><td className="text-right">{pkr(bill.total)}</td></tr>
          </tbody>
        </table>
        <div className="text-sm">Payment method: <b>{bill.paymentMethod}</b> &middot; Status: <b>{bill.paid ? "PAID" : "UNPAID"}</b></div>
        <div className="text-center text-xs text-slate-500 mt-3">Thank you. Please collect your medicines from Pharmacy after payment.<br />ABSAR MEDICAL CLINIC (AMC) — verify this receipt by scanning the QR code.</div>
      </div>

      {/* Edit the bill — Admin / Doctor */}
      <div className="no-print bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold">Edit this receipt (Admin / Doctor) — paid or unpaid</h2>
        <p className="text-sm text-slate-600">Remove a medicine or test the patient does not want, or add a medicine. The total recalculates automatically.</p>
        {v.prescriptions.map((p) => (
          <form key={p.id} action={removePrescriptionItem} className="flex justify-between text-sm border-b py-1">
            <input type="hidden" name="itemId" value={p.id} /><input type="hidden" name="billId" value={bill.id} />
            <span>Remove medicine: {p.medicine.brandName} x {p.qty} — {pkr(p.price * p.qty)}</span>
            <button className="text-red-600 font-bold">Remove</button>
          </form>
        ))}
        {v.labOrders.map((o) => (
          <form key={o.id} action={removeLabOrder} className="flex justify-between text-sm border-b py-1">
            <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="billId" value={bill.id} />
            <span>Remove test: {o.labTest.name} — {pkr(o.price)}</span>
            <button className="text-red-600 font-bold">Remove</button>
          </form>
        ))}
        <form action={addMedicineToVisit} className="flex flex-wrap gap-2 items-end">
          <input type="hidden" name="visitId" value={v.id} />
          <select name="medicineId" required className="border rounded p-2 flex-1 min-w-[200px]">
            <option value="">Add a medicine…</option>
            {medicines.map((m) => (<option key={m.id} value={m.id}>{m.brandName} - {m.generic} {m.strength} - {pkr(m.price)} / {m.packSize}</option>))}
          </select>
          <select name="unit" className="border rounded p-2"><option value="TABLET">Tablets</option><option value="BOX">Whole box</option></select>
          <input name="qty" type="number" defaultValue={1} min={1} className="border rounded p-2 w-20" />
          <input name="dosage" placeholder="Dosage" className="border rounded p-2" />
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Add medicine</button>
        </form>
        <form action={updateBillDiscount} className="flex flex-wrap gap-2 items-end">
          <input type="hidden" name="billId" value={bill.id} />
          <label className="text-sm">Discount / concession (PKR)<input name="discount" type="number" defaultValue={bill.discount} min={0} className="block border rounded p-2 w-32" /></label>
          <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Update discount</button>
        </form>
      </div>

      {!bill.paid && (
        <form action={takePayment} className="no-print bg-white rounded-xl p-4 shadow text-center">
          <input type="hidden" name="billId" value={bill.id} />
          <p className="text-sm mb-2">Take payment of <b>{pkr(bill.total)}</b> by {bill.paymentMethod}, then the patient goes to Pharmacy.</p>
          <button className="bg-amc-green text-white px-6 py-2 rounded-lg font-bold">Take payment - {pkr(bill.total)}</button>
        </form>
      )}
      {bill.paid && <div className="no-print bg-emerald-100 text-emerald-900 rounded-xl p-4 text-center font-bold">Paid. Patient is now at Pharmacy.</div>}
    </div>
  );
}
