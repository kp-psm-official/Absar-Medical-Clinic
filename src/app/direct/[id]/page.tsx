import Image from "next/image";
import AmcLogo from "@/components/AmcLogo";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/session";
import { pkr, qrUrl, receiptVerifyText } from "@/lib/utils";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

// Separate receipt/report for a direct lab or pharmacy sale
// (no doctor referral). A4, 0.3 inch margin, QR code for verification.
export default async function DirectReceiptPage({ params }: { params: { id: string } }) {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  const sale = await prisma.directSale.findUnique({
    where: { id: parseInt(params.id, 10) },
    include: { patient: true },
  });
  if (!sale) return notFound();
  const items = JSON.parse(sale.items || "[]") as { name: string; qty: number; unit: string; price: number; result: string; params?: { name: string; unit: string; range: string; result: string }[] }[];
  const verifyText = receiptVerifyText(`DIRECT-${sale.kind}`, sale.id, sale.total);
  const title = sale.kind === "LAB" ? "Laboratory Receipt / Report" : "Pharmacy Receipt";
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2">
        <PrintButton />
        <a href={sale.kind === "LAB" ? "/lab" : "/pharmacy"} className="bg-slate-200 px-4 py-2 rounded-lg font-bold">Back</a>
        <span className="text-sm text-slate-600 self-center">A4 receipt, 0.3 inch margin. Direct sale — no doctor referral.</span>
      </div>
      <div className="print-area bg-white rounded-xl p-4 shadow max-w-3xl mx-auto">
        <div className="flex justify-between items-start border-b pb-3">
          <div className="text-center flex-1">
            <AmcLogo animated={false} className="h-16 w-auto mx-auto" />
            <div className="font-extrabold text-xl text-amc-navy mt-2">ABSAR MEDICAL CLINIC (AMC)</div>
            <div className="text-sm mt-1">{title} #{sale.id}</div>
            <div className="text-sm">{sale.createdAt.toLocaleString()}</div>
          </div>
          <div className="text-center ml-3">
            <Image src={qrUrl(verifyText)} alt="QR code to verify this receipt" width={120} height={120} unoptimized />
            <div className="text-xs text-slate-500">Scan to verify<br />AMC-DIRECT-{sale.id}</div>
          </div>
        </div>
        <div className="text-sm py-2 border-b">
          <div>Patient: <b>{sale.patient.name}</b></div>
          <div>Father: {sale.patient.fatherName} &middot; Phone: {sale.patient.phone}</div>
          <div>CNIC: {sale.patient.cnic || "-"} &middot; Age: {sale.patient.age} &middot; {sale.patient.gender}</div>
          <div>Direct {sale.kind === "LAB" ? "laboratory" : "pharmacy"} sale — no doctor referral.</div>
        </div>
        <table className="w-full text-sm my-2">
          <thead><tr className="border-b text-left"><th className="py-1">Item</th><th className="py-1 text-center">Qty</th><th className="py-1 text-right">Amount</th>{sale.kind === "LAB" && <th className="py-1">Result</th>}</tr></thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} className="border-b">
                <td className="py-1">{it.name}
                  {sale.kind === "LAB" && it.params && it.params.length > 0 && (
                    <table className="w-full text-xs mt-1">
                      <thead><tr className="text-left text-slate-500"><th className="py-0.5">Parameter</th><th>Result</th><th>Unit</th><th>Normal Range</th></tr></thead>
                      <tbody>
                        {it.params.map((prm, j) => (
                          <tr key={j} className="border-t"><td className="py-0.5 font-semibold">{prm.name}</td><td className="font-bold">{prm.result || "—"}</td><td>{prm.unit || "—"}</td><td>{prm.range || "—"}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </td>
                <td className="text-center">{it.qty} {it.unit === "BOX" ? "box" : it.unit === "TEST" ? "test" : "tabs"}</td>
                <td className="text-right">{pkr(it.price * it.qty)}</td>
                {sale.kind === "LAB" && <td>{it.result || "—"}</td>}
              </tr>
            ))}
            <tr className="font-extrabold text-base"><td className="py-1">TOTAL</td><td></td><td className="text-right">{pkr(sale.total)}</td>{sale.kind === "LAB" && <td></td>}</tr>
          </tbody>
        </table>
        <div className="text-sm">Payment method: <b>{sale.paymentMethod}</b> &middot; Status: <b>{sale.paid ? "PAID" : "UNPAID"}</b></div>
        <div className="text-center text-xs text-slate-500 mt-3">Thank you.<br />ABSAR MEDICAL CLINIC (AMC) — verify this receipt by scanning the QR code.</div>
      </div>
    </div>
  );
}
