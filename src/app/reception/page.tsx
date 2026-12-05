import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/session";
import { TIME_SLOTS, todayStr } from "@/lib/utils";
import PatientRegisterForm from "@/components/PatientRegisterForm";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

export default async function Reception({
  searchParams,
}: {
  searchParams: { q?: string; patient?: string; duplicate?: string; rescheduled?: string; error?: string };
}) {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  const q = searchParams.q || "";
  const patients = await prisma.patient.findMany({
    where: q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { fatherName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { cnic: { contains: q } }, { address: { contains: q, mode: "insensitive" } }] }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const doctors = await prisma.doctor.findMany({ where: { active: true } });
  const labVisits = await prisma.visit.findMany({
    where: { labOrders: { some: { status: "COMPLETED" } } },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { patient: true, doctor: true, labOrders: true },
  });
  const appointments = await prisma.appointment.findMany({
    where: { status: "SCHEDULED" },
    orderBy: [{ date: "asc" }, { time: "asc" }],
    take: 20,
    include: { doctor: true },
  });
  const selectedId = searchParams.patient ? parseInt(searchParams.patient, 10) : null;

  return (
    <div className="space-y-4">
      <HmsNav role={session.role} />
      <h1 className="text-2xl font-extrabold text-amc-navy">Reception</h1>
      <p className="text-sm text-slate-600">Register a patient, find a returning patient, check in scheduled appointments, then start their visit.</p>
      {searchParams.rescheduled && <div className="bg-emerald-100 text-emerald-900 p-3 rounded font-bold text-sm">Appointment rescheduled successfully.</div>}
      {searchParams.error === "slot-taken" && <div className="bg-red-100 text-red-900 p-3 rounded font-bold text-sm">That doctor already has a scheduled booking at the requested date and time.</div>}

      {searchParams.duplicate && <div className="bg-amber-100 text-amber-900 p-3 rounded font-bold">A patient with this CNIC or phone number is already registered. Please use the existing patient below instead of registering them again.</div>}
      <div className="grid md:grid-cols-2 gap-4">
        <PatientRegisterForm action="/api/reception/register-patient" />

        <div className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold">2. Search patient / start a visit</h2>
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Search name, father name, phone, CNIC or address" className="flex-1 border rounded p-2" />
            <button className="bg-amc-navy text-white px-3 rounded font-bold">Search</button>
          </form>
          <form action="/api/reception/start-visit" method="post" className="space-y-2">
            <select name="patientId" required defaultValue={selectedId || ""} className="w-full border rounded p-2">
              <option value="">Select patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name} - {p.phone} {p.cnic ? `(${p.cnic})` : ""}</option>
              ))}
            </select>
            <select name="doctorId" required className="w-full border rounded p-2">
              <option value="">Select doctor</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.name} - {d.department}</option>
              ))}
            </select>
            <label className="text-sm block">Registration fee (PKR)
              <input name="registrationFee" type="number" defaultValue={200} className="w-full border rounded p-2" />
            </label>
            <p className="text-xs text-slate-500">The consultation fee is set for each doctor and added to the bill automatically. Not here.</p>
            <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold w-full">Start visit - send to Doctor</button>
          </form>
          {patients.length === 0 && <p className="text-sm text-slate-500">No patients found.</p>}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Lab reports — all of a patient&apos;s tests on one A4 page</h2>
        {labVisits.length === 0 ? (
          <p className="text-sm text-slate-500">No completed lab tests yet. Finished tests will appear here, ready to print.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {labVisits.map((v) => (
              <li key={v.id} className="flex flex-wrap gap-2 justify-between border-b py-1">
                <span>{v.patient.name} — {v.doctor.name} &middot; {v.labOrders.length} test{v.labOrders.length === 1 ? "" : "s"}</span>
                <a href={`/lab-report/${v.id}`} className="text-amc-dark font-bold underline">Print full lab report</a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Scheduled appointments &mdash; check-in or reschedule</h2>
        {appointments.length === 0 ? (
          <p className="text-sm text-slate-500">No appointments booked yet. You can book one on the Appointments page.</p>
        ) : (
          <ul className="text-sm space-y-2">
            {appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-2 items-center justify-between border-b py-2">
                <div>
                  <span className="font-bold text-amc-navy">#{a.id} {a.patientName}</span> &middot; {a.phone}
                  <div className="text-xs text-slate-500">{a.doctor.name} ({a.doctor.department}) &middot; {a.date} {a.time}</div>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <form action="/api/appointments/reschedule" method="post" className="flex flex-wrap gap-1.5 items-center">
                    <input type="hidden" name="id" value={a.id} />
                    <input type="date" name="date" defaultValue={a.date} min={todayStr()} className="border rounded px-2 py-1 text-xs" />
                    <select name="time" defaultValue={a.time} className="border rounded px-2 py-1 text-xs">
                      {TIME_SLOTS.map((t) => (<option key={t} value={t}>{t}</option>))}
                    </select>
                    <button className="bg-slate-100 border border-slate-300 text-amc-navy px-2.5 py-1 rounded text-xs font-bold">Reschedule</button>
                  </form>
                  <form action="/api/appointments/cancel" method="post">
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-red-600 text-xs font-bold px-2 py-1">Cancel</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-slate-500 mt-2">To check in a patient with an appointment: register them first if they are new, then start a visit and choose the same doctor.</p>
      </div>
    </div>
  );
}
