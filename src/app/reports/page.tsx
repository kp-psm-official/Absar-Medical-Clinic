import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveStaffRecord, hasAnyPermission } from "@/lib/session";
import { pkr, todayStr } from "@/lib/utils";
import { visitStatusLabel } from "@/lib/workflow";
import HmsNav from "@/components/HmsNav";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!hasAnyPermission(staff, ["REPORTS_FINANCIAL", "AUDIT_VIEW_ALL"])) {
    return (
      <div className="space-y-4">
        <HmsNav staff={staff} />
        <div className="bg-white border border-red-200 rounded-xl p-6 space-y-2">
          <h1 className="text-xl font-bold text-red-700">Access Restricted</h1>
          <p className="text-sm text-slate-600">
            Financial reports and system audit logs are restricted to Administrators and Accountants.
          </p>
          <Link href="/dashboard" className="inline-block bg-amc-navy text-white px-4 py-2 rounded-lg text-sm font-bold">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const today = todayStr();
  const from = searchParams.from || today;
  const to = searchParams.to || today;
  const fromDate = new Date(`${from}T00:00:00+05:00`);
  const toDate = new Date(`${to}T23:59:59+05:00`);

  const [
    transactions,
    unpaidBills,
    directPaidAgg,
    visitsByStatus,
    appointmentsCount,
    labCompletedCount,
    stockMovements,
    auditLogs,
    loginLogs,
  ] = await Promise.all([
    prisma.paymentTransaction.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate } },
      orderBy: { createdAt: "desc" },
      include: { bill: { include: { visit: { include: { patient: true, doctor: true } } } } },
    }),
    prisma.bill.findMany({
      where: { paid: false, status: { not: "REFUNDED" } },
      include: { visit: { include: { patient: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.directSale.aggregate({
      _sum: { total: true },
      where: { paid: true, createdAt: { gte: fromDate, lte: toDate } },
    }),
    prisma.visit.groupBy({
      by: ["status"],
      _count: { id: true },
      where: { createdAt: { gte: fromDate, lte: toDate } },
    }),
    prisma.appointment.count({ where: { date: { gte: from, lte: to } } }),
    prisma.labOrder.count({
      where: {
        status: { in: ["RELEASED", "COMPLETED", "VERIFIED"] },
        createdAt: { gte: fromDate, lte: toDate },
      },
    }),
    prisma.stockMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { medicine: true },
    }),
    staff.role === "ADMIN"
      ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 })
      : prisma.auditLog.findMany({ where: { userId: staff.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    staff.role === "ADMIN"
      ? prisma.loginAudit.findMany({ orderBy: { createdAt: "desc" }, take: 30 })
      : Promise.resolve([]),
  ]);

  const grossCollected = transactions
    .filter((t) => t.kind === "PAYMENT")
    .reduce((s, t) => s + t.amount, 0);
  const totalRefunded = transactions
    .filter((t) => t.kind === "REFUND")
    .reduce((s, t) => s + t.amount, 0);
  const directSalesTotal = directPaidAgg._sum.total || 0;
  const netCollections = grossCollected - totalRefunded + directSalesTotal;
  const outstandingTotal = unpaidBills.reduce((s, b) => s + Math.max(0, b.total - b.paidAmount), 0);

  const byMethod: Record<string, number> = {};
  for (const t of transactions) {
    if (t.kind === "PAYMENT") {
      byMethod[t.method] = (byMethod[t.method] || 0) + t.amount;
    }
  }

  return (
    <div className="space-y-6">
      <HmsNav staff={staff} />

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-amc-navy">Financial Reports &amp; Audit Logs</h1>
          <p className="text-sm text-slate-600">
            Real database collections, outstanding balances, stock movements, and immutable audit history.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <form className="flex flex-wrap gap-2 items-center">
            <input type="date" name="from" defaultValue={from} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm" />
            <span className="text-xs text-slate-500">to</span>
            <input type="date" name="to" defaultValue={to} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm" />
            <button className="bg-amc-navy text-white px-3.5 py-1.5 rounded-lg text-sm font-bold">Filter</button>
          </form>
          <PrintButton />
        </div>
      </div>

      <div className="print-area space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Visit Payments ({from} to {to})</div>
            <div className="text-2xl font-extrabold text-amc-green mt-1">{pkr(grossCollected)}</div>
            <div className="text-xs text-slate-500 mt-1">Direct sales: {pkr(directSalesTotal)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Refunds Issued</div>
            <div className="text-2xl font-extrabold text-red-700 mt-1">{pkr(totalRefunded)}</div>
            <div className="text-xs text-slate-500 mt-1">Net collections: {pkr(netCollections)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Outstanding Balances</div>
            <div className="text-2xl font-extrabold text-amber-700 mt-1">{pkr(outstandingTotal)}</div>
            <div className="text-xs text-slate-500 mt-1">{unpaidBills.length} unpaid/partial bills</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Clinic Activity</div>
            <div className="text-2xl font-extrabold text-amc-navy mt-1">{appointmentsCount} appts</div>
            <div className="text-xs text-slate-500 mt-1">Lab released: {labCompletedCount}</div>
          </div>
        </div>

        {/* Collections by Method & Visits by Status */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h2 className="font-bold text-amc-navy mb-2">Collections by Payment Method</h2>
            {Object.keys(byMethod).length === 0 ? (
              <p className="text-sm text-slate-500">No payment transactions in selected date range.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {Object.entries(byMethod).map(([m, amt]) => (
                  <li key={m} className="py-2 flex justify-between font-semibold">
                    <span>{m}</span>
                    <span className="text-amc-green">{pkr(amt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h2 className="font-bold text-amc-navy mb-2">Visits by Workflow Stage</h2>
            {visitsByStatus.length === 0 ? (
              <p className="text-sm text-slate-500">No visits created in selected date range.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {visitsByStatus.map((v) => (
                  <li key={v.status} className="py-2 flex justify-between">
                    <span>{visitStatusLabel(v.status)}</span>
                    <span className="font-bold text-amc-navy">{v._count.id}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Payment Transactions */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h2 className="font-bold text-amc-navy mb-3">Payment &amp; Refund Transactions ({transactions.length})</h2>
          {transactions.length === 0 ? (
            <p className="text-sm text-slate-500">No transactions recorded in this range.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Patient</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2 pr-3 font-mono text-xs">{t.reference}</td>
                      <td className="py-2 pr-3 font-semibold">{t.bill.visit.patient.name} (Bill #{t.billId})</td>
                      <td className={`py-2 pr-3 font-bold text-xs ${t.kind === "REFUND" ? "text-red-700" : "text-amc-green"}`}>{t.kind}</td>
                      <td className="py-2 pr-3">{t.method}</td>
                      <td className="py-2 pr-3 font-bold">{pkr(t.amount)}</td>
                      <td className="py-2 text-xs text-slate-500">{t.createdAt.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Pharmacy Stock Movements */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 no-print">
        <h2 className="font-bold text-amc-navy mb-2">Recent Pharmacy Stock Movements</h2>
        {stockMovements.length === 0 ? (
          <p className="text-sm text-slate-500">No stock movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Medicine</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Change</th>
                  <th className="py-2 pr-3">Balance</th>
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 pr-3 font-semibold">{m.medicine.brandName}</td>
                    <td className="py-2 pr-3">{m.kind}</td>
                    <td className={`py-2 pr-3 font-bold ${m.delta < 0 ? "text-red-700" : "text-amc-green"}`}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="py-2 pr-3">{m.balanceAfter}</td>
                    <td className="py-2 pr-3 text-slate-600">{m.reference} {m.batchNo ? `(Batch ${m.batchNo})` : ""}</td>
                    <td className="py-2 text-slate-500">{m.createdAt.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Immutable Audit Logs */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 no-print">
        <h2 className="font-bold text-amc-navy mb-2">
          {staff.role === "ADMIN" ? "System Audit Trail (Latest 50)" : "Your Activity Audit Trail"}
        </h2>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left border-b border-slate-200 uppercase text-slate-500">
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Details / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-3 whitespace-nowrap text-slate-500">{log.createdAt.toLocaleString()}</td>
                  <td className="py-2 pr-3 font-semibold">{log.userName || `User #${log.userId || "-"}`}</td>
                  <td className="py-2 pr-3 font-bold text-amc-navy">{log.userRole}</td>
                  <td className="py-2 pr-3 font-mono text-amc-green">{log.action}</td>
                  <td className="py-2 pr-3 text-slate-600">
                    {log.entityType} {log.entityId ? `#${log.entityId}` : ""}
                    {log.patientId ? ` · Patient #${log.patientId}` : ""}
                    {log.visitId ? ` · Visit #${log.visitId}` : ""}
                    {log.reason ? ` — Reason: ${log.reason}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {auditLogs.length === 0 && <p className="text-sm text-slate-500 py-3">No audit entries yet.</p>}
        </div>
      </div>

      {/* Login History (Admin Only) */}
      {staff.role === "ADMIN" && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 no-print">
          <h2 className="font-bold text-amc-navy mb-2">Staff Login History (Latest 30)</h2>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left border-b border-slate-200 uppercase text-slate-500">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Username</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Outcome</th>
                  <th className="py-2">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loginLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 whitespace-nowrap text-slate-500">{l.createdAt.toLocaleString()}</td>
                    <td className="py-2 pr-3 font-semibold">{l.username}</td>
                    <td className="py-2 pr-3">{l.role || "-"}</td>
                    <td className={`py-2 pr-3 font-bold ${l.success ? "text-amc-green" : "text-red-700"}`}>
                      {l.success ? "SUCCESS" : `FAILED (${l.reason})`}
                    </td>
                    <td className="py-2 text-slate-500">{l.ipAddress || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
