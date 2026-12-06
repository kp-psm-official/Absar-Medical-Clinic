import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr, PAYMENT_METHODS } from "@/lib/utils";
import { getActiveStaffRecord, hasPermission } from "@/lib/session";
import { canAccessPortal } from "@/lib/rbac";
import { BILLING_QUEUE_STATUSES, visitStatusBadgeClass, visitStatusLabel } from "@/lib/workflow";
import HmsNav from "@/components/HmsNav";
import DeptNotifications from "@/components/DeptNotifications";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: { q?: string; directPaid?: string };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!canAccessPortal(staff, "billing")) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Billing & Receipts Portal"
        allowedRolesText="Super Administrator, Receptionist, Accountant, or Reception-enabled Staff"
      />
    );
  }

  const canCollect = hasPermission(staff, "BILLING_COLLECT");
  const q = (searchParams.q || "").trim();

  const [visits, directPending, recalled] = await Promise.all([
    prisma.visit.findMany({
      where: { status: { in: BILLING_QUEUE_STATUSES } },
      orderBy: { createdAt: "asc" },
      include: {
        patient: true,
        doctor: true,
        prescriptions: { where: { finalized: true, unavailable: false }, include: { medicine: true } },
        labOrders: { where: { status: { notIn: ["CANCELLED", "REJECTED"] } }, include: { labTest: true } },
        bill: true,
      },
    }),
    prisma.directSale.findMany({
      where: { paid: false },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { patient: true },
    }),
    q
      ? prisma.bill.findMany({
          where: {
            OR: [
              { id: isNaN(parseInt(q, 10)) ? -1 : parseInt(q, 10) },
              { visit: { patient: { name: { contains: q, mode: "insensitive" } } } },
              { visit: { patient: { phone: { contains: q } } } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 15,
          include: { visit: { include: { patient: true, doctor: true } } },
        })
      : prisma.bill.findMany({
          orderBy: { createdAt: "desc" },
          take: 15,
          include: { visit: { include: { patient: true, doctor: true } } },
        }),
  ]);

  return (
    <div className="space-y-5">
      <HmsNav staff={staff} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-amc-navy">Billing &amp; Financial Counter</h1>
          <p className="text-sm text-slate-600">
            Consolidated visit invoices (registration, consultation, laboratory, and finalized pharmacy items), partial/full collections, receipts, and audited refunds.
          </p>
        </div>
        {hasPermission(staff, "REPORTS_FINANCIAL") && (
          <Link href="/reports" className="bg-amc-navy text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-amc-dark transition">
            Financial Reports &rarr;
          </Link>
        )}
      </div>

      {canCollect && <DeptNotifications dept="RECEPTION" backPath="/billing" />}

      {searchParams.directPaid && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Direct walk-in receipt #{searchParams.directPaid} payment collected by Reception and marked PAID.
        </div>
      )}

      {directPending.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow border border-amber-200 space-y-2">
          <h2 className="font-bold text-amc-navy">
            Walk-In Direct Lab / Pharmacy Sales Awaiting Reception Payment ({directPending.length})
          </h2>
          <p className="text-xs text-slate-600">
            Payment collection across the clinic can only be completed by Reception.
          </p>
          <div className="space-y-2 text-sm">
            {directPending.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <div>
                  <span className="font-bold text-amc-navy">
                    Direct {s.kind} #{s.id} &mdash; {s.patient.name}
                  </span>{" "}
                  ({s.patient.phone}) &middot; <b>{pkr(s.total)}</b>{" "}
                  <Link href={`/direct/${s.id}`} className="text-xs text-amc-dark underline ml-2">
                    View Receipt
                  </Link>
                </div>
                {canCollect && (
                  <form action="/api/direct/mark-paid" method="post" className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="saleId" value={s.id} />
                    <input type="hidden" name="back" value="/billing" />
                    <select name="paymentMethod" defaultValue={s.paymentMethod || "Cash"} className="border rounded px-2 py-1 text-xs">
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    <button className="bg-amc-green text-white px-3 py-1 rounded-lg text-xs font-bold hover:bg-amc-dark transition">
                      Collect &amp; Mark Paid ({pkr(s.total)})
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <form className="bg-white rounded-xl p-4 shadow flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search bills — bill number, patient name or phone"
          className="flex-1 border rounded p-2 text-sm"
        />
        <button className="bg-amc-navy text-white px-4 rounded font-bold text-sm">Search Bills</button>
      </form>

      {visits.length === 0 && (
        <div className="bg-white rounded-xl p-4 shadow text-sm text-slate-600">
          No patients are currently waiting in the billing queue.
        </div>
      )}

      {visits.map((v) => {
        const labTotal = v.labOrders.reduce((s, o) => s + o.price, 0);
        const medTotal = v.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
        const subtotal = v.registrationFee + v.consultationFee + labTotal + medTotal;
        return (
          <div key={v.id} className="bg-white rounded-xl p-4 shadow space-y-3 border border-slate-200">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-extrabold text-lg text-amc-navy">
                  {v.patient.name} &mdash; {v.doctor.name}
                </div>
                <div className="text-xs text-slate-600">
                  Visit #{v.id} &middot; Phone: {v.patient.phone} &middot;{" "}
                  <span className={`px-2 py-0.5 rounded-full font-bold ${visitStatusBadgeClass(v.status)}`}>
                    {visitStatusLabel(v.status)}
                  </span>
                </div>
              </div>
              {v.bill && (
                <Link href={`/billing/${v.bill.id}`} className="bg-amc-navy text-white px-3 py-1.5 rounded-lg text-xs font-bold self-start">
                  Open Bill #{v.bill.id} ({v.bill.status})
                </Link>
              )}
            </div>

            {v.concessionAdvice > 0 && (
              <div className="bg-amber-100 text-amber-900 p-2.5 rounded-lg text-sm font-bold">
                Doctor advised concession: {pkr(v.concessionAdvice)}
                {v.concessionNote ? ` — ${v.concessionNote}` : ""}.
              </div>
            )}

            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b">
                  <td className="py-1">Registration fee</td>
                  <td className="text-right">{pkr(v.registrationFee)}</td>
                </tr>
                <tr className="border-b">
                  <td className="py-1">Consultation fee ({v.doctor.name})</td>
                  <td className="text-right">{pkr(v.consultationFee)}</td>
                </tr>
                {v.labOrders.map((o) => (
                  <tr key={o.id} className="border-b">
                    <td className="py-1">Lab: {o.labTest.name}</td>
                    <td className="text-right">{pkr(o.price)}</td>
                  </tr>
                ))}
                {v.prescriptions.map((p) => (
                  <tr key={p.id} className="border-b">
                    <td className="py-1">
                      Medicine: {p.medicine.brandName} x {p.qty} {p.unit === "BOX" ? "box" : "tablets"}
                    </td>
                    <td className="text-right">{pkr(p.price * p.qty)}</td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td className="py-1.5">Subtotal</td>
                  <td className="text-right">{pkr(subtotal)}</td>
                </tr>
              </tbody>
            </table>

            {canCollect && (
              <form action="/api/billing/create" method="post" className="flex flex-wrap gap-2 items-end pt-1">
                <input type="hidden" name="visitId" value={v.id} />
                <label className="text-xs font-semibold">
                  Discount / concession (PKR)
                  <input
                    name="discount"
                    type="number"
                    defaultValue={v.bill?.discount ?? v.concessionAdvice ?? 0}
                    min={0}
                    className="block border rounded p-2 w-36 text-sm mt-0.5"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Payment method
                  <select name="paymentMethod" defaultValue={v.bill?.paymentMethod || "Cash"} className="block border rounded p-2 text-sm mt-0.5">
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
                  {v.bill ? "Update & Open Bill" : "Generate Invoice & Collect Payment"}
                </button>
              </form>
            )}
          </div>
        );
      })}

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold text-amc-navy mb-2">
          {q ? `Matching Bills for “${q}”` : "Recent Bills & Receipts"}
        </h2>
        {recalled.length === 0 ? (
          <p className="text-sm text-slate-500">No bills found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Bill #</th>
                  <th className="py-2 pr-3">Patient</th>
                  <th className="py-2 pr-3">Doctor</th>
                  <th className="py-2 pr-3">Net Total</th>
                  <th className="py-2 pr-3">Paid</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {recalled.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-3 font-bold">#{b.id}</td>
                    <td className="py-2 pr-3">{b.visit.patient.name}</td>
                    <td className="py-2 pr-3 text-xs">{b.visit.doctor.name}</td>
                    <td className="py-2 pr-3 font-semibold">{pkr(b.total)}</td>
                    <td className="py-2 pr-3">{pkr(b.paidAmount)}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          b.status === "PAID"
                            ? "bg-emerald-100 text-emerald-900"
                            : b.status === "REFUNDED"
                              ? "bg-red-100 text-red-900"
                              : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-2">
                      <Link href={`/billing/${b.id}`} className="text-amc-dark font-bold underline text-xs">
                        Open Receipt / Collect / Refund
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
