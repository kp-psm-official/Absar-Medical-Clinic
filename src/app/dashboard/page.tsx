import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr, todayStr } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import AmcLogo from "@/components/AmcLogo";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");

  const today = todayStr();

  const [
    doctorCount,
    labCount,
    billingCount,
    pharmacyCount,
    completedCount,
    totalPatients,
    activeDoctors,
    activeStaff,
    todaysAppointments,
    pendingAppointments,
    todayRevenueAgg,
    totalRevenueAgg,
    unpaidBillsCount,
    lowStock,
    directSales,
    recentVisits,
  ] = await Promise.all([
    prisma.visit.count({ where: { status: "DOCTOR" } }),
    prisma.visit.count({ where: { status: "LAB" } }),
    prisma.visit.count({ where: { status: "BILLING" } }),
    prisma.visit.count({ where: { status: "PHARMACY" } }),
    prisma.visit.count({ where: { status: "COMPLETED" } }),
    prisma.patient.count(),
    prisma.doctor.count({ where: { active: true } }),
    prisma.staff.count({ where: { active: true } }),
    prisma.appointment.count({ where: { date: today, status: "SCHEDULED" } }),
    prisma.appointment.count({ where: { status: "SCHEDULED" } }),
    prisma.bill.aggregate({
      _sum: { total: true },
      where: {
        paid: true,
        createdAt: { gte: new Date(`${today}T00:00:00+05:00`), lt: new Date(`${today}T23:59:59+05:00`) },
      },
    }),
    prisma.bill.aggregate({ _sum: { total: true }, where: { paid: true } }),
    prisma.bill.count({ where: { paid: false } }),
    prisma.medicine.findMany({
      where: { stock: { lte: 10 } },
      orderBy: { stock: "asc" },
      take: 8,
    }),
    prisma.directSale.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { patient: true },
    }),
    prisma.visit.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { patient: true, doctor: true },
    }),
  ]);

  const todaysRevenue = todayRevenueAgg._sum.total || 0;
  const totalRevenue = totalRevenueAgg._sum.total || 0;

  const stages = [
    { label: "Waiting for Doctor", count: doctorCount, href: "/doctor", color: "bg-emerald-50 border-emerald-200 text-emerald-950" },
    { label: "In Laboratory", count: labCount, href: "/lab", color: "bg-amber-50 border-amber-200 text-amber-950" },
    { label: "At Billing", count: billingCount, href: "/billing", color: "bg-amber-50 border-amber-200 text-amber-950" },
    { label: "At Pharmacy", count: pharmacyCount, href: "/pharmacy", color: "bg-emerald-50 border-emerald-200 text-emerald-950" },
    { label: "Completed Visits", count: completedCount, href: "/reception", color: "bg-slate-50 border-slate-200 text-slate-900" },
  ];

  return (
    <div className="space-y-5">
      <HmsNav role={session.role} />

      <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
        <AmcLogo className="h-14 sm:h-16 w-auto" />
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-amc-navy">
            Clinic Operations Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Signed in as <strong>{session.name}</strong> ({session.role}) &middot; Reception &rarr; Doctor &rarr; Laboratory &rarr; Billing &rarr; Pharmacy
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link href="/reception" className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
            + New Patient
          </Link>
          {session.role === "ADMIN" && (
            <Link href="/admin#add-staff" className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
              Admin &amp; Add Staff
            </Link>
          )}
          <Link href="/appointments" className="border border-slate-300 bg-white text-amc-navy px-4 py-2 rounded-lg font-bold text-sm hover:bg-slate-50 transition">
            Appointments
          </Link>
        </div>
      </div>

      {/* Live Queue Stages */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {stages.map((s) => (
          <Link key={s.label} href={s.href} className={`${s.color} border rounded-xl p-4 shadow-sm hover:shadow transition`}>
            <div className="text-3xl font-extrabold">{s.count}</div>
            <div className="text-xs sm:text-sm font-semibold mt-1">{s.label}</div>
          </Link>
        ))}
      </div>

      {/* Key Database Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Registered Patients</div>
          <div className="text-2xl font-extrabold text-amc-navy mt-1">{totalPatients}</div>
          <div className="text-xs text-slate-500 mt-1">Doctors: {activeDoctors} &middot; Staff: {activeStaff}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Appointments</div>
          <div className="text-2xl font-extrabold text-amc-navy mt-1">{todaysAppointments} today</div>
          <div className="text-xs text-slate-500 mt-1">Total scheduled: {pendingAppointments}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Today&apos;s Revenue (Paid)</div>
          <div className="text-2xl font-extrabold text-amc-green mt-1">{pkr(todaysRevenue)}</div>
          <div className="text-xs text-slate-500 mt-1">All-time paid: {pkr(totalRevenue)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Outstanding Unpaid Bills</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{unpaidBillsCount}</div>
          <Link href="/billing" className="text-xs font-bold text-amc-green hover:underline mt-1 inline-block">
            Open Billing &rarr;
          </Link>
        </div>
      </div>

      {/* Low Stock & Direct Sales */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-bold text-amc-navy">Low Stock Medicines (&le; 10)</h2>
            <Link href="/pharmacy" className="text-xs font-bold text-amc-green hover:underline">Manage Pharmacy &rarr;</Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-slate-500">No medicines are low in stock.</p>
          ) : (
            <ul className="text-sm divide-y divide-slate-100">
              {lowStock.map((m) => (
                <li key={m.id} className="flex justify-between py-2 gap-2">
                  <span className="truncate">{m.brandName} ({m.generic})</span>
                  <span className="font-bold text-red-600 shrink-0">Stock {m.stock} &middot; {pkr(m.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h2 className="font-bold text-amc-navy mb-2">Recent Direct Lab / Pharmacy Sales</h2>
          {directSales.length === 0 ? (
            <p className="text-sm text-slate-500">No direct sales recorded yet.</p>
          ) : (
            <ul className="text-sm divide-y divide-slate-100">
              {directSales.map((s) => (
                <li key={s.id} className="flex justify-between py-2 gap-2">
                  <Link href={`/direct/${s.id}`} className="font-medium text-amc-navy hover:underline truncate">
                    {s.kind} &mdash; {s.patient.name}
                  </Link>
                  <span className="text-xs text-slate-600 shrink-0">
                    {pkr(s.total)} &middot; {s.paid ? "Paid" : "Unpaid"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Visits */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h2 className="font-bold text-amc-navy mb-2">Recent Visits</h2>
        {recentVisits.length === 0 ? (
          <p className="text-sm text-slate-500">No visits yet. Register a patient at Reception to begin.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Visit</th>
                  <th className="py-2 pr-3">Patient</th>
                  <th className="py-2 pr-3">Doctor</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentVisits.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2 pr-3 font-semibold text-slate-500">#{v.id}</td>
                    <td className="py-2 pr-3 font-semibold text-amc-navy">{v.patient.name}</td>
                    <td className="py-2 pr-3">{v.doctor.name}</td>
                    <td className="py-2 pr-3 font-bold text-xs text-amc-green">{v.status}</td>
                    <td className="py-2 text-xs text-slate-500">{v.createdAt.toLocaleString()}</td>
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
