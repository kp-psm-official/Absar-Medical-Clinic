import Link from "next/link";
import AmcLogo from "@/components/AmcLogo";
import { prisma } from "@/lib/prisma";
import { pkr, todayStr } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // Admin links on this page are shown to Admin only. Other staff see
  // only their own portals; they cannot add staff or open Admin pages.
  const isAdmin = getStaffSession()?.role === "ADMIN";
  const [doctorCount, labCount, billingCount, pharmacyCount, completedCount] = await Promise.all([
    prisma.visit.count({ where: { status: "DOCTOR" } }),
    prisma.visit.count({ where: { status: "LAB" } }),
    prisma.visit.count({ where: { status: "BILLING" } }),
    prisma.visit.count({ where: { status: "PHARMACY" } }),
    prisma.visit.count({ where: { status: "COMPLETED" } }),
  ]);
  const today = todayStr();
  const todaysAppointments = await prisma.appointment.count({
    where: { date: today, status: "SCHEDULED" },
  });
  const revenueAgg = await prisma.bill.aggregate({
    _sum: { total: true },
    where: { paid: true, createdAt: { gte: new Date(`${today}T00:00:00+05:00`), lt: new Date(`${today}T23:59:59+05:00`) } },
  });
  const todaysRevenue = revenueAgg._sum.total || 0;
  const lowStock = await prisma.medicine.findMany({
    where: { stock: { lte: 10 } },
    orderBy: { stock: "asc" },
    take: 10,
  });
  const directSales = await prisma.directSale.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { patient: true },
  });
  const recentVisits = await prisma.visit.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { patient: true, doctor: true },
  });

  const stages = [
    { label: "Waiting for Doctor", count: doctorCount, href: "/doctor", color: "bg-emerald-100 text-emerald-900" },
    { label: "In Laboratory", count: labCount, href: "/lab", color: "bg-amber-100 text-amber-900" },
    { label: "At Billing", count: billingCount, href: "/billing", color: "bg-amber-100 text-amber-900" },
    { label: "At Pharmacy", count: pharmacyCount, href: "/pharmacy", color: "bg-emerald-100 text-emerald-900" },
    { label: "Completed Today", count: completedCount, href: "/", color: "bg-slate-100 text-slate-900" },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow flex flex-wrap items-center gap-4">
        <AmcLogo className="h-14 sm:h-16 w-auto" />
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-amc-navy">ABSAR MEDICAL CLINIC (AMC)</h1>
          <p className="text-sm text-slate-600 mt-1">
            Reception &rarr; Doctor &rarr; Laboratory &rarr; Billing &rarr; Pharmacy. One patient, one visit, one receipt.
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link href="/reception" className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm">New Patient</Link>
          {isAdmin && <Link href="/admin#add-staff" className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold text-sm">Admin &amp; Add Staff</Link>}
          <Link href="/appointments" className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-sm">Book Appointment</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/reception" className="bg-white border border-slate-200 px-3.5 py-2 rounded-lg font-bold text-amc-navy hover:bg-slate-50">Reception</Link>
        <Link href="/doctor" className="bg-white border border-slate-200 px-3.5 py-2 rounded-lg font-bold text-amc-navy hover:bg-slate-50">Doctor</Link>
        <Link href="/lab" className="bg-white border border-slate-200 px-3.5 py-2 rounded-lg font-bold text-amc-navy hover:bg-slate-50">Laboratory</Link>
        <Link href="/billing" className="bg-white border border-slate-200 px-3.5 py-2 rounded-lg font-bold text-amc-navy hover:bg-slate-50">Billing</Link>
        <Link href="/pharmacy" className="bg-white border border-slate-200 px-3.5 py-2 rounded-lg font-bold text-amc-navy hover:bg-slate-50">Pharmacy</Link>
        {isAdmin && <Link href="/admin" className="bg-white border border-slate-200 px-3.5 py-2 rounded-lg font-bold text-amc-dark hover:bg-slate-50">Admin Portal</Link>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {stages.map((s) => (
          <Link key={s.label} href={s.href} className={`${s.color} rounded-xl p-4 shadow`}>
            <div className="text-3xl font-extrabold">{s.count}</div>
            <div className="text-sm font-semibold">{s.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl p-4 shadow">
          <div className="text-sm text-slate-500">Today&apos;s revenue (paid bills)</div>
          <div className="text-2xl font-extrabold text-amc-dark">{pkr(todaysRevenue)}</div>
          <div className="text-sm text-slate-500 mt-2">Today&apos;s appointments: <b>{todaysAppointments}</b></div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow md:col-span-2">
          <h2 className="font-bold mb-2">Low stock medicines</h2>
          {lowStock.length === 0 ? (
            <p className="text-sm text-slate-500">No medicines are low in stock. Add medicines in Pharmacy or Setup.</p>
          ) : (
            <ul className="text-sm space-y-1">
              {lowStock.map((m) => (
                <li key={m.id} className="flex justify-between border-b py-1">
                  <span>{m.brandName} ({m.generic})</span>
                  <span className="font-bold text-red-600">Stock {m.stock} &middot; {pkr(m.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Direct lab / pharmacy sales (no doctor) — visible to all staff</h2>
        {directSales.length === 0 ? (
          <p className="text-sm text-slate-500">No direct sales yet. The Laboratory and Pharmacy can sell directly from their own pages.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {directSales.map((s) => (
              <li key={s.id} className="flex justify-between border-b py-1">
                <span>{s.kind} — {s.patient.name}</span>
                <span>{s.createdAt.toLocaleString()} &middot; {pkr(s.total)} &middot; {s.paid ? "Paid" : "Unpaid"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Recent visits</h2>
        {recentVisits.length === 0 ? (
          <p className="text-sm text-slate-500">
            No visits yet. Go to Reception, register a patient and start a visit, then follow the flow.
            If you have not added doctors and lab tests yet, please add them in Setup first.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b"><th className="py-1">Patient</th><th>Doctor</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {recentVisits.map((v) => (
                <tr key={v.id} className="border-b">
                  <td className="py-1">{v.patient.name}</td>
                  <td>{v.doctor.name}</td>
                  <td>{v.status}</td>
                  <td>{v.createdAt.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
