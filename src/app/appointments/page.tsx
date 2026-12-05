import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { pkr, TIME_SLOTS, todayStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Appointments({
  searchParams,
}: {
  searchParams: { booked?: string; error?: string; doctorId?: string };
}) {
  const [doctors, list, settings] = await Promise.all([
    prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.appointment.findMany({
      orderBy: [{ date: "asc" }, { time: "asc" }],
      take: 30,
      include: { doctor: true },
    }),
    prisma.clinicSetting.findMany(),
  ]);

  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0315-8306278");
  const address = get("clinicAddress", "Rustam, Mardan, Khyber Pakhtunkhwa");
  const regFee = get("registrationFee", "200");
  const preselectedDoctorId = searchParams.doctorId || "";
  const minDate = todayStr();

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <Link href="/" className="text-xs font-bold text-amc-dark hover:underline">
            &larr; Back to Home
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy mt-1">
            Book an Appointment
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pick your doctor, date, and time slot. You can also call Reception at{" "}
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-amc-dark hover:underline">
              {phone}
            </a>.
          </p>
        </div>
      </div>

      {searchParams.booked && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 p-4 text-sm font-semibold">
          Your appointment is booked. Please arrive 10 minutes early and bring your CNIC.
        </div>
      )}

      {searchParams.error === "slot-taken" && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-950 p-4 text-sm font-semibold">
          That time slot is already taken for this doctor. Please choose another time or date.
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          action="/api/appointments/book"
          method="post"
          className="lg:col-span-7 bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-4"
        >
          <h2 className="font-bold text-lg text-amc-navy">Appointment Details</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-amc-navy">
              Patient full name *
              <input
                name="patientName"
                required
                placeholder="Full name"
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green"
              />
            </label>

            <label className="block text-sm font-semibold text-amc-navy">
              Mobile number *
              <input
                name="phone"
                required
                placeholder="03XX-XXXXXXX"
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green"
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-amc-navy">
            Doctor *
            <select
              name="doctorId"
              required
              defaultValue={preselectedDoctorId}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-normal bg-white focus:outline-none focus:ring-2 focus:ring-amc-green"
            >
              <option value="">Select doctor</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} &mdash; {d.department} ({pkr(d.fee)})
                </option>
              ))}
            </select>
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-amc-navy">
              Date *
              <input
                name="date"
                type="date"
                required
                min={minDate}
                defaultValue={minDate}
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green"
              />
            </label>

            <label className="block text-sm font-semibold text-amc-navy">
              Time slot *
              <select
                name="time"
                required
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-normal bg-white focus:outline-none focus:ring-2 focus:ring-amc-green"
              >
                <option value="">Select time</option>
                {TIME_SLOTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {doctors.length === 0 && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              No active doctors are currently available for online booking. Call {phone}.
            </p>
          )}

          <button
            disabled={doctors.length === 0}
            className="w-full bg-amc-green text-white px-5 py-3 rounded-lg font-bold text-sm sm:text-base hover:bg-amc-dark transition disabled:opacity-50"
          >
            Book Appointment
          </button>
        </form>

        <aside className="lg:col-span-5 bg-[#F7FAF8] rounded-xl p-5 sm:p-6 border border-slate-200 space-y-3 text-sm text-slate-700">
          <h2 className="font-bold text-lg text-amc-navy">Before your visit</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Please arrive 10 minutes before your slot so Reception can register or check your file.</li>
            <li>Bring your CNIC and any previous prescriptions or lab reports.</li>
            <li>Registration fee is Rs {regFee}, plus the doctor&apos;s consultation fee shown in the dropdown.</li>
            <li>OPD hours: Mon &ndash; Sat, 9:00 AM &ndash; 6:00 PM (Sunday closed).</li>
            <li>Location: {address}.</li>
          </ul>
        </aside>
      </div>

      <div className="bg-white rounded-xl p-5 border border-slate-200">
        <h2 className="font-bold text-lg text-amc-navy mb-3">Upcoming Appointments</h2>
        {list.length === 0 ? (
          <p className="text-sm text-slate-500">No appointments booked yet.</p>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {list.map((a) => (
                <div key={a.id} className="border border-slate-200 rounded-lg p-3.5 text-sm space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-amc-navy">{a.patientName}</div>
                      <div className="text-xs text-slate-500">{a.phone}</div>
                    </div>
                    <span
                      className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        a.status === "SCHEDULED"
                          ? "bg-emerald-100 text-emerald-800"
                          : a.status === "CANCELLED"
                            ? "bg-red-100 text-red-800"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700">
                    {a.doctor.name} ({a.doctor.department})
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                    <span className="font-semibold text-amc-navy">{a.date} &middot; {a.time}</span>
                    {a.status === "SCHEDULED" && (
                      <form action="/api/appointments/cancel" method="post">
                        <input type="hidden" name="id" value={a.id} />
                        <button className="text-red-600 font-bold py-1 px-2">Cancel</button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-4">Patient</th>
                    <th className="py-2 pr-4">Doctor</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-4">
                        <div className="font-semibold text-amc-navy">{a.patientName}</div>
                        <div className="text-xs text-slate-500">{a.phone}</div>
                      </td>
                      <td className="py-2.5 pr-4">{a.doctor.name}</td>
                      <td className="py-2.5 pr-4">{a.date}</td>
                      <td className="py-2.5 pr-4 font-semibold">{a.time}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-block text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            a.status === "SCHEDULED"
                              ? "bg-emerald-100 text-emerald-800"
                              : a.status === "CANCELLED"
                                ? "bg-red-100 text-red-800"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {a.status === "SCHEDULED" && (
                          <form action="/api/appointments/cancel" method="post">
                            <input type="hidden" name="id" value={a.id} />
                            <button className="text-xs font-bold text-red-600 hover:underline">Cancel</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
