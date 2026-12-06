import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr, todayStr } from "@/lib/utils";
import { getActiveStaffRecord, hasAnyPermission, hasPermission } from "@/lib/session";
import { canAccessPortal, type PortalKey } from "@/lib/rbac";
import {
  BILLING_QUEUE_STATUSES,
  DOCTOR_QUEUE_STATUSES,
  LAB_QUEUE_STATUSES,
  PHARMACY_QUEUE_STATUSES,
  visitStatusBadgeClass,
  visitStatusLabel,
} from "@/lib/workflow";
import AmcLogo from "@/components/AmcLogo";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");

  const isAdmin = staff.role === "ADMIN";
  const canSeeFinance = hasAnyPermission(staff, ["REPORTS_FINANCIAL", "BILLING_VIEW"]);
  const canReception = canAccessPortal(staff, "reception");
  const canPharmacy = canAccessPortal(staff, "pharmacy");
  const canReports = canAccessPortal(staff, "reports");

  const today = todayStr();
  const todayStart = new Date(`${today}T00:00:00+05:00`);
  const todayEnd = new Date(`${today}T23:59:59+05:00`);
  const todayRange = { gte: todayStart, lte: todayEnd };

  const [
    // Today's state counts
    todayDoctorCount,
    todayLabCount,
    todayBillingCount,
    todayPharmacyCount,
    todayCompletedCount,
    todayNewPatients,
    todayAppointments,
    todayRevenueAgg,
    todayUnpaidBillsCount,
    todayRecallsCount,
    todayVisits,
    // Previous all states counts (created before today)
    prevDoctorCount,
    prevLabCount,
    prevBillingCount,
    prevPharmacyCount,
    prevCompletedCount,
    prevPatientsCount,
    prevUnpaidBillsCount,
    allRevenueAgg,
    prevVisits,
    // Operational snapshots
    activeDoctors,
    activeStaff,
    lowStock,
    directSalesToday,
  ] = await Promise.all([
    prisma.visit.count({ where: { createdAt: todayRange, status: { in: DOCTOR_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: todayRange, status: { in: LAB_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: todayRange, status: { in: BILLING_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: todayRange, status: { in: PHARMACY_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: todayRange, status: "COMPLETED" } }),
    prisma.patient.count({ where: { createdAt: todayRange } }),
    prisma.appointment.count({ where: { date: today, status: { in: ["SCHEDULED", "ARRIVED"] } } }),
    prisma.paymentTransaction.aggregate({
      _sum: { amount: true },
      where: { kind: "PAYMENT", createdAt: todayRange },
    }),
    prisma.bill.count({ where: { createdAt: todayRange, paid: false, status: { not: "REFUNDED" } } }),
    prisma.patientRecall.count({ where: { createdAt: todayRange, status: { notIn: ["COMPLETED", "CANCELLED"] } } }),
    prisma.visit.findMany({
      where: { createdAt: todayRange },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { patient: true, doctor: true },
    }),

    prisma.visit.count({ where: { createdAt: { lt: todayStart }, status: { in: DOCTOR_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: { lt: todayStart }, status: { in: LAB_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: { lt: todayStart }, status: { in: BILLING_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: { lt: todayStart }, status: { in: PHARMACY_QUEUE_STATUSES } } }),
    prisma.visit.count({ where: { createdAt: { lt: todayStart }, status: "COMPLETED" } }),
    prisma.patient.count({ where: { createdAt: { lt: todayStart } } }),
    prisma.bill.count({ where: { createdAt: { lt: todayStart }, paid: false, status: { not: "REFUNDED" } } }),
    prisma.bill.aggregate({ _sum: { paidAmount: true } }),
    prisma.visit.findMany({
      where: { createdAt: { lt: todayStart } },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { patient: true, doctor: true },
    }),

    prisma.doctor.count({ where: { active: true } }),
    prisma.staff.count({ where: { active: true } }),
    prisma.medicine.findMany({
      where: { stock: { lte: 10 } },
      orderBy: { stock: "asc" },
      take: 8,
    }),
    prisma.directSale.findMany({
      where: { createdAt: todayRange },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { patient: true },
    }),
  ]);

  const todaysRevenue = todayRevenueAgg._sum.amount || 0;
  const totalRevenue = allRevenueAgg._sum.paidAmount || 0;

  const todayStages: {
    label: string;
    count: number;
    href: string;
    portal: PortalKey;
    color: string;
  }[] = [
    { label: "Doctor Queue (Today)", count: todayDoctorCount, href: "/doctor", portal: "doctor", color: "bg-emerald-50 border-emerald-200 text-emerald-950" },
    { label: "In Laboratory (Today)", count: todayLabCount, href: "/lab", portal: "lab", color: "bg-amber-50 border-amber-200 text-amber-950" },
    { label: "At Billing (Today)", count: todayBillingCount, href: "/billing", portal: "billing", color: "bg-amber-50 border-amber-200 text-amber-950" },
    { label: "At Pharmacy (Today)", count: todayPharmacyCount, href: "/pharmacy", portal: "pharmacy", color: "bg-emerald-50 border-emerald-200 text-emerald-950" },
    { label: "Completed (Today)", count: todayCompletedCount, href: "/reception", portal: "reception", color: "bg-slate-50 border-slate-200 text-slate-900" },
  ];

  const previousStages: {
    label: string;
    count: number;
    href: string;
    portal: PortalKey;
  }[] = [
    { label: "Prev. Doctor Carryover", count: prevDoctorCount, href: "/doctor", portal: "doctor" },
    { label: "Prev. Lab Carryover", count: prevLabCount, href: "/lab", portal: "lab" },
    { label: "Prev. Billing Carryover", count: prevBillingCount, href: "/billing", portal: "billing" },
    { label: "Prev. Pharmacy Carryover", count: prevPharmacyCount, href: "/pharmacy", portal: "pharmacy" },
    { label: "Prev. Completed Visits", count: prevCompletedCount, href: "/reception", portal: "reception" },
  ];

  return (
    <div className="space-y-6">
      <HmsNav staff={staff} />

      <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
        <AmcLogo className="h-14 sm:h-16 w-auto" />
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-amc-navy">
            Clinic Operations Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Active Date: <strong>{today}</strong> &middot; Doctors: {activeDoctors} &middot; Active Staff: {activeStaff}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {canReception && (
            <Link href="/reception" className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
              + New Patient / Check-In
            </Link>
          )}
          {canReports && (
            <Link href="/reports" className="border border-slate-300 bg-white text-amc-navy px-4 py-2 rounded-lg font-bold text-sm hover:bg-slate-50 transition">
              Reports &amp; Audit
            </Link>
          )}
          {isAdmin && (
            <Link href="/admin#add-staff" className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
              Admin &amp; Add Staff
            </Link>
          )}
        </div>
      </div>

      {/* SECTION 1: TODAY'S LIVE STATE ONLY */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-amc-navy">
            Today&apos;s Clinic State ({today})
          </h2>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">
            Live Today Only
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {todayStages.map((s) =>
            canAccessPortal(staff, s.portal) ? (
              <Link key={s.label} href={s.href} className={`${s.color} border rounded-xl p-4 shadow-sm hover:shadow transition`}>
                <div className="text-3xl font-extrabold">{s.count}</div>
                <div className="text-xs sm:text-sm font-semibold mt-1">{s.label} &rarr;</div>
              </Link>
            ) : (
              <div key={s.label} className={`${s.color} border rounded-xl p-4 opacity-90`}>
                <div className="text-3xl font-extrabold">{s.count}</div>
                <div className="text-xs sm:text-sm font-semibold mt-1">{s.label}</div>
              </div>
            )
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">New Patients Today</div>
            <div className="text-2xl font-extrabold text-amc-navy mt-1">{todayNewPatients}</div>
            <div className="text-xs text-slate-500 mt-1">Recalls opened today: {todayRecallsCount}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Today&apos;s Appointments</div>
            <div className="text-2xl font-extrabold text-amc-navy mt-1">{todayAppointments}</div>
            <div className="text-xs text-slate-500 mt-1">Scheduled / Arrived today</div>
          </div>
          {canSeeFinance ? (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Today&apos;s Collections</div>
                <div className="text-2xl font-extrabold text-amc-green mt-1">{pkr(todaysRevenue)}</div>
                <div className="text-xs text-slate-500 mt-1">Collected by Reception today</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Unpaid Bills Today</div>
                <div className="text-2xl font-extrabold text-amber-700 mt-1">{todayUnpaidBillsCount}</div>
                {hasPermission(staff, "BILLING_VIEW") && (
                  <Link href="/billing" className="text-xs font-bold text-amc-green hover:underline mt-1 inline-block">
                    Open Billing &rarr;
                  </Link>
                )}
              </div>
            </>
          ) : (
            <div className="col-span-2 bg-white border border-slate-200 rounded-xl p-4 flex items-center">
              <div>
                <div className="text-xs text-slate-500">Signed-in Role</div>
                <div className="text-sm font-bold text-amc-navy mt-0.5">
                  {staff.name} &mdash; {staff.department || staff.role}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold text-amc-navy mb-2">Today&apos;s Visits ({todayVisits.length})</h3>
            {todayVisits.length === 0 ? (
              <p className="text-sm text-slate-500">No visits checked in today yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="text-left border-b text-xs uppercase text-slate-500">
                      <th className="py-1.5 pr-2">Visit</th>
                      <th className="py-1.5 pr-2">Patient</th>
                      <th className="py-1.5 pr-2">Doctor</th>
                      <th className="py-1.5">State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {todayVisits.map((v) => (
                      <tr key={v.id}>
                        <td className="py-1.5 pr-2 font-semibold text-slate-500">#{v.id}</td>
                        <td className="py-1.5 pr-2 font-semibold text-amc-navy">{v.patient.name}</td>
                        <td className="py-1.5 pr-2 text-xs">{v.doctor.name}</td>
                        <td className="py-1.5">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${visitStatusBadgeClass(v.status)}`}>
                            {visitStatusLabel(v.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-amc-navy">Today&apos;s Walk-In Direct Sales</h3>
              </div>
              {directSalesToday.length === 0 ? (
                <p className="text-sm text-slate-500">No walk-in direct sales recorded today.</p>
              ) : (
                <ul className="text-sm divide-y divide-slate-100">
                  {directSalesToday.map((s) => (
                    <li key={s.id} className="flex justify-between py-2 gap-2">
                      <Link href={`/direct/${s.id}`} className="font-medium text-amc-navy hover:underline truncate">
                        {s.kind} &mdash; {s.patient.name}
                      </Link>
                      <span className="text-xs text-slate-600 shrink-0">
                        {pkr(s.total)} &middot; {s.paid ? "Paid" : "Awaiting Reception"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-amc-navy">Low Stock Medicines (&le; 10)</h3>
                {canPharmacy && (
                  <Link href="/pharmacy" className="text-xs font-bold text-amc-green hover:underline">Manage Pharmacy &rarr;</Link>
                )}
              </div>
              {lowStock.length === 0 ? (
                <p className="text-sm text-slate-500">No medicines are low in stock.</p>
              ) : (
                <ul className="text-xs divide-y divide-slate-100">
                  {lowStock.map((m) => (
                    <li key={m.id} className="flex justify-between py-1.5 gap-2">
                      <span className="truncate">{m.brandName} ({m.generic})</span>
                      <span className="font-bold text-red-600 shrink-0">Stock {m.stock}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: PREVIOUS ALL STATES (HISTORICAL / PRIOR DAYS) */}
      <section className="space-y-4 pt-4 border-t-2 border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-amc-navy">
              Previous All States (Before {today})
            </h2>
            <p className="text-xs text-slate-500">
              Historical record summary and any carryover items remaining from previous days.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-200 text-slate-800">
            Previous Days &amp; All-Time History
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {previousStages.map((s) => (
            <div key={s.label} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="text-2xl font-extrabold text-amc-navy">{s.count}</div>
              <div className="text-xs font-semibold text-slate-700 mt-1">{s.label}</div>
              {s.count > 0 && canAccessPortal(staff, s.portal) && (
                <Link href={s.href} className="text-[11px] font-bold text-amc-green hover:underline mt-1 inline-block">
                  Open &rarr;
                </Link>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Previously Registered Patients</div>
            <div className="text-xl font-extrabold text-amc-navy mt-1">{prevPatientsCount}</div>
          </div>
          {canSeeFinance && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">All-Time Total Collections</div>
                <div className="text-xl font-extrabold text-amc-navy mt-1">{pkr(totalRevenue)}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Prior Unpaid Bills Carryover</div>
                <div className="text-xl font-extrabold text-amber-700 mt-1">{prevUnpaidBillsCount}</div>
              </div>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h3 className="font-bold text-amc-navy mb-2">Recent Previous-Day Visits</h3>
          {prevVisits.length === 0 ? (
            <p className="text-sm text-slate-500">No visits recorded before today.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Visit</th>
                    <th className="py-2 pr-3">Patient</th>
                    <th className="py-2 pr-3">Doctor</th>
                    <th className="py-2 pr-3">Previous State</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prevVisits.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2 pr-3 font-semibold text-slate-500">#{v.id}</td>
                      <td className="py-2 pr-3 font-semibold text-amc-navy">{v.patient.name}</td>
                      <td className="py-2 pr-3">{v.doctor.name}</td>
                      <td className="py-2 pr-3">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${visitStatusBadgeClass(v.status)}`}>
                          {visitStatusLabel(v.status)}
                        </span>
                      </td>
                      <td className="py-2 text-xs text-slate-500">{v.createdAt.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
