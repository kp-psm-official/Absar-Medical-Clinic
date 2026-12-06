import Image from "next/image";
import Link from "next/link";
import AmcLogo from "@/components/AmcLogo";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveStaffRecord, hasPermission } from "@/lib/session";
import { canAccessPortal } from "@/lib/rbac";
import MedicinePicker from "@/components/MedicinePicker";
import { PAYMENT_METHODS, pkr, qrUrl, receiptVerifyText } from "@/lib/utils";
import PrintButton from "@/components/PrintButton";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { paid?: string; refunded?: string; error?: string };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!canAccessPortal(staff, "billing")) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Receipt & Billing Detail"
        allowedRolesText="Super Administrator, Receptionist, Accountant, or Reception-enabled Staff"
      />
    );
  }

  const billId = parseInt(params.id, 10);
  if (!billId) return notFound();

  const bill = await prisma.bill.findUnique({
    where: { id: billId },
    include: {
      transactions: { orderBy: { createdAt: "desc" } },
      visit: {
        include: {
          patient: true,
          doctor: true,
          prescriptions: { where: { finalized: true, unavailable: false }, include: { medicine: true } },
          labOrders: { where: { status: { notIn: ["CANCELLED", "REJECTED"] } }, include: { labTest: true } },
        },
      },
    },
  });
  if (!bill) return notFound();

  const canCollect = hasPermission(staff, "BILLING_COLLECT");
  const canRefund = hasPermission(staff, "BILLING_REFUND");
  const canEditClinical =
    hasPermission(staff, "PRESCRIPTION_WRITE") || hasPermission(staff, "LAB_ORDER_WRITE");

  const v = bill.visit;
  const labTotal = v.labOrders.reduce((s, o) => s + o.price, 0);
  const medTotal = v.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
  const remaining = Math.max(0, bill.total - bill.paidAmount);
  const verifyText = receiptVerifyText("AMC", bill.id, bill.total);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2 items-center">
        <PrintButton />
        <Link href="/billing" className="bg-slate-200 px-4 py-2 rounded-lg font-bold text-sm">
          Back to Billing
        </Link>
        <Link href="/dashboard" className="border border-slate-300 px-3 py-2 rounded-lg font-bold text-sm">
          Dashboard
        </Link>
        <span className="text-xs text-slate-600">
          A4 receipt, 0.3 inch margin. QR code verifies authentic AMC bill total.
        </span>
      </div>

      {searchParams.paid && (
        <div className="no-print bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm max-w-3xl mx-auto">
          Payment recorded successfully. Bill status: {bill.status}.
        </div>
      )}
      {searchParams.refunded && (
        <div className="no-print bg-amber-100 border border-amber-300 text-amber-900 p-3 rounded-lg font-bold text-sm max-w-3xl mx-auto">
          Refund recorded and logged in audit trail.
        </div>
      )}
      {searchParams.error === "refund-reason-required" && (
        <div className="no-print bg-red-100 border border-red-300 text-red-900 p-3 rounded-lg font-bold text-sm max-w-3xl mx-auto">
          A written refund reason is mandatory.
        </div>
      )}
      {(searchParams.error === "invalid-amount" || searchParams.error === "invalid-refund-amount") && (
        <div className="no-print bg-red-100 border border-red-300 text-red-900 p-3 rounded-lg font-bold text-sm max-w-3xl mx-auto">
          Please enter a valid positive amount within the remaining/refundable balance.
        </div>
      )}

      {/* Printable A4 Receipt */}
      <div className="print-area bg-white rounded-xl p-4 shadow max-w-3xl mx-auto">
        <div className="flex justify-between items-start border-b pb-3">
          <div className="text-center flex-1">
            <AmcLogo animated={false} className="h-16 w-auto mx-auto" />
            <div className="font-extrabold text-xl text-amc-navy mt-2">ABSAR MEDICAL CLINIC (AMC)</div>
            <div className="text-sm mt-1">
              Official Receipt / Bill #{bill.id} &middot; Visit #{v.id}
            </div>
            <div className="text-sm">{bill.createdAt.toLocaleString()}</div>
          </div>
          <div className="text-center ml-3">
            <Image src={qrUrl(verifyText)} alt="QR code to verify this receipt" width={110} height={110} unoptimized />
            <div className="text-xs text-slate-500">
              Scan to verify
              <br />
              AMC-{bill.id}
            </div>
          </div>
        </div>

        <div className="text-sm py-2 border-b">
          <div>
            Patient: <b>{v.patient.name}</b>
          </div>
          <div>
            Father: {v.patient.fatherName || "-"} &middot; Phone: {v.patient.phone}
          </div>
          <div>
            CNIC: {v.patient.cnic || "-"} &middot; Age: {v.patient.age} &middot; {v.patient.gender}
          </div>
          <div>
            Doctor: {v.doctor.name} ({v.doctor.department})
          </div>
          {v.concessionAdvice > 0 && (
            <div>
              Concession note: {pkr(v.concessionAdvice)}
              {v.concessionNote ? ` — ${v.concessionNote}` : ""}
            </div>
          )}
        </div>

        <table className="w-full text-sm my-2">
          <thead>
            <tr className="border-b text-left">
              <th className="py-1">Item</th>
              <th className="py-1 text-center">Qty</th>
              <th className="py-1 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="py-1">Registration fee</td>
              <td className="text-center">1</td>
              <td className="text-right">{pkr(v.registrationFee)}</td>
            </tr>
            <tr className="border-b">
              <td className="py-1">Consultation fee</td>
              <td className="text-center">1</td>
              <td className="text-right">{pkr(v.consultationFee)}</td>
            </tr>
            {v.labOrders.map((o) => (
              <tr key={o.id} className="border-b">
                <td className="py-1">Lab: {o.labTest.name}</td>
                <td className="text-center">1</td>
                <td className="text-right">{pkr(o.price)}</td>
              </tr>
            ))}
            {v.prescriptions.map((p) => (
              <tr key={p.id} className="border-b">
                <td className="py-1">
                  Medicine: {p.medicine.brandName} ({p.medicine.generic} {p.medicine.strength})
                  {p.dosage ? ` — ${p.dosage}` : ""}
                  {p.duration ? ` · ${p.duration}` : ""}
                </td>
                <td className="text-center">
                  {p.qty} {p.unit === "BOX" ? "box" : "tabs"}
                </td>
                <td className="text-right">{pkr(p.price * p.qty)}</td>
              </tr>
            ))}
            <tr className="border-b">
              <td className="py-1">Lab subtotal</td>
              <td></td>
              <td className="text-right">{pkr(labTotal)}</td>
            </tr>
            <tr className="border-b">
              <td className="py-1">Medicines subtotal</td>
              <td></td>
              <td className="text-right">{pkr(medTotal)}</td>
            </tr>
            {bill.discount > 0 && (
              <tr className="border-b">
                <td className="py-1">Discount / concession</td>
                <td></td>
                <td className="text-right">- {pkr(bill.discount)}</td>
              </tr>
            )}
            <tr className="font-extrabold text-base border-b">
              <td className="py-1">NET TOTAL</td>
              <td></td>
              <td className="text-right">{pkr(bill.total)}</td>
            </tr>
            <tr className="text-sm">
              <td className="py-1">Amount Paid</td>
              <td></td>
              <td className="text-right font-bold text-emerald-800">{pkr(bill.paidAmount)}</td>
            </tr>
            {bill.refundAmount > 0 && (
              <tr className="text-sm">
                <td className="py-1">Refunded ({bill.refundReason})</td>
                <td></td>
                <td className="text-right font-bold text-red-700">{pkr(bill.refundAmount)}</td>
              </tr>
            )}
            <tr className="text-sm font-bold">
              <td className="py-1">Remaining Balance</td>
              <td></td>
              <td className="text-right">{pkr(remaining)}</td>
            </tr>
          </tbody>
        </table>

        <div className="text-sm">
          Payment method: <b>{bill.paymentMethod}</b> &middot; Status: <b>{bill.status}</b>
        </div>
        <div className="text-center text-xs text-slate-500 mt-3">
          Thank you. Collect prescribed medicines from AMC Pharmacy after payment settlement.
          <br />
          ABSAR MEDICAL CLINIC (AMC) &mdash; verify this receipt by scanning the QR code.
        </div>
      </div>

      {/* Collect Partial / Full Payment */}
      {canCollect && remaining > 0 && (
        <form action="/api/billing/take-payment" method="post" className="no-print bg-white rounded-xl p-4 shadow max-w-3xl mx-auto space-y-3 border border-emerald-200">
          <h2 className="font-bold text-amc-navy">Collect Payment (Remaining Balance: {pkr(remaining)})</h2>
          <input type="hidden" name="billId" value={bill.id} />
          <div className="grid sm:grid-cols-3 gap-2">
            <label className="text-xs font-semibold">
              Amount to Collect (PKR)
              <input name="amount" type="number" min={1} max={remaining} defaultValue={remaining} className="w-full border rounded p-2 text-sm mt-0.5" />
            </label>
            <label className="text-xs font-semibold">
              Payment Method
              <select name="paymentMethod" defaultValue={bill.paymentMethod || "Cash"} className="w-full border rounded p-2 text-sm mt-0.5">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              Receipt / Reference Note
              <input name="note" placeholder="Optional cash/transfer note" className="w-full border rounded p-2 text-sm mt-0.5" />
            </label>
          </div>
          {v.prescriptions.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" name="creditRelease" />
              Authorize Pharmacy release alongside partial payment (credit-approved visits only)
            </label>
          )}
          <button className="bg-amc-green text-white px-6 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
            Record Payment
          </button>
        </form>
      )}

      {bill.paid && bill.status === "PAID" && (
        <div className="no-print bg-emerald-100 text-emerald-900 rounded-xl p-3 text-center font-bold text-sm max-w-3xl mx-auto">
          Bill settled in full ({pkr(bill.paidAmount)}).
          {v.prescriptions.length > 0 ? " Patient may collect medicines at Pharmacy." : ""}
        </div>
      )}

      {/* Discount / Concession Update (Reception & Admin) */}
      {canCollect && (
        <form action="/api/billing/update-discount" method="post" className="no-print bg-white rounded-xl p-4 shadow max-w-3xl mx-auto flex flex-wrap gap-2 items-end">
          <input type="hidden" name="billId" value={bill.id} />
          <label className="text-xs font-semibold">
            Update Approved Discount / Concession (PKR)
            <input name="discount" type="number" defaultValue={bill.discount} min={0} className="block border rounded p-2 w-40 text-sm mt-0.5" />
          </label>
          <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold text-sm">
            Update Discount &amp; Recalculate
          </button>
        </form>
      )}

      {/* Audited Refund (Reception & Admin) */}
      {canRefund && bill.paidAmount > 0 && (
        <form action="/api/billing/refund" method="post" className="no-print bg-white rounded-xl p-4 shadow max-w-3xl mx-auto space-y-2 border border-red-200">
          <h2 className="font-bold text-red-700 text-sm">Issue Audited Refund (Max refundable: {pkr(bill.paidAmount)})</h2>
          <input type="hidden" name="billId" value={bill.id} />
          <div className="grid sm:grid-cols-3 gap-2">
            <label className="text-xs font-semibold">
              Refund Amount (PKR)
              <input name="amount" type="number" min={1} max={bill.paidAmount} required className="w-full border rounded p-2 text-sm mt-0.5" />
            </label>
            <label className="text-xs font-semibold">
              Refund Method
              <select name="paymentMethod" defaultValue="Cash" className="w-full border rounded p-2 text-sm mt-0.5">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              Mandatory Reason *
              <input name="reason" required placeholder="Why refund is issued" className="w-full border rounded p-2 text-sm mt-0.5" />
            </label>
          </div>
          <button className="bg-red-600 text-white px-4 py-1.5 rounded-lg font-bold text-xs">
            Process Audited Refund
          </button>
        </form>
      )}

      {/* Doctor / Admin ONLY Clinical Item Modifications */}
      {canEditClinical && (
        <div className="no-print bg-white rounded-xl p-4 shadow space-y-3 max-w-3xl mx-auto border border-slate-200">
          <h2 className="font-bold text-amc-navy">Clinical Receipt Adjustments (Authorized Doctor / Admin Only)</h2>
          <p className="text-xs text-slate-600">
            Remove an undispensed medicine or unperformed test, or prescribe an additional medicine. Totals recalculate automatically.
          </p>
          {v.prescriptions.map((p) => (
            <form key={p.id} action="/api/billing/remove-prescription" method="post" className="flex justify-between text-xs border-b py-1.5">
              <input type="hidden" name="itemId" value={p.id} />
              <input type="hidden" name="billId" value={bill.id} />
              <span>
                Medicine: {p.medicine.brandName} x {p.qty} — {pkr(p.price * p.qty)}
              </span>
              {!p.dispensed ? (
                <button className="text-red-600 font-bold">Remove</button>
              ) : (
                <span className="text-slate-400 font-semibold">Already dispensed</span>
              )}
            </form>
          ))}
          {v.labOrders.map((o) => (
            <form key={o.id} action="/api/billing/remove-lab-order" method="post" className="flex justify-between text-xs border-b py-1.5">
              <input type="hidden" name="orderId" value={o.id} />
              <input type="hidden" name="billId" value={bill.id} />
              <span>
                Test: {o.labTest.name} — {pkr(o.price)}
              </span>
              <button className="text-red-600 font-bold">Remove</button>
            </form>
          ))}
          <form action="/api/doctor/add-medicine" method="post" className="flex flex-wrap gap-2 items-end pt-2">
            <input type="hidden" name="visitId" value={v.id} />
            <div className="flex-1 min-w-[220px]">
              <MedicinePicker name="medicineId" required placeholder="Add a medicine — type name or formula…" />
            </div>
            <select name="unit" className="border rounded p-2 text-xs">
              <option value="TABLET">Tablets</option>
              <option value="BOX">Whole box</option>
            </select>
            <input name="qty" type="number" defaultValue={1} min={1} className="border rounded p-2 w-20 text-xs" />
            <input name="dosage" placeholder="Dosage" className="border rounded p-2 text-xs" />
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-xs">Add Medicine</button>
          </form>
        </div>
      )}

      {/* Payment & Refund Transaction Ledger */}
      {bill.transactions.length > 0 && (
        <div className="no-print bg-white rounded-xl p-4 shadow max-w-3xl mx-auto">
          <h2 className="font-bold text-sm text-amc-navy mb-2">Payment &amp; Refund Ledger</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="py-1">Reference</th>
                <th className="py-1">Kind</th>
                <th className="py-1">Amount</th>
                <th className="py-1">Method</th>
                <th className="py-1">Note / Reason</th>
                <th className="py-1">Date</th>
              </tr>
            </thead>
            <tbody>
              {bill.transactions.map((tx) => (
                <tr key={tx.id} className="border-b">
                  <td className="py-1 font-mono">{tx.reference}</td>
                  <td className="py-1 font-bold">{tx.kind}</td>
                  <td className="py-1 font-bold">{pkr(tx.amount)}</td>
                  <td className="py-1">{tx.method}</td>
                  <td className="py-1">{tx.note || "-"}</td>
                  <td className="py-1 text-slate-500">{tx.createdAt.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
