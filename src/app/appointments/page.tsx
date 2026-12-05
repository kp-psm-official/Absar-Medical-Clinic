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
  const phone = get("clinicPhone", "0312-1234567");
  const address = get("clinicAddress", "Rustam, Mardan, Khyber Pakhtunkhwa");
  const regFee = get("registrationFee", "200");
  const preselectedDoctorId = searchParams.doctorId || "";
  const minDate = todayStr();

  return (
    <div className="space-y-8 py-2">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div className="space-y-2 max-w-2xl">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-amc-dark hover:text-amc-green transition">
            <span>&larr; Back to Home</span>
          </Link>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-amc-navy tracking-tight">
            Book an Appointment
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Reserve your preferred doctor and time slot online to minimize waiting at the clinic. No account or mobile app required.
          </p>
        </div>
        <div className="text-xs sm:text-sm text-slate-600 bg-amc-surface border border-slate-200/80 rounded-xl px-4 py-3 shrink-0">
          <div className="font-bold text-amc-navy">Need help booking?</div>
          <div>
            Call Reception:{" "}
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-amc-dark hover:underline">
              {phone}
            </a>
          </div>
        </div>
      </div>

      {/* Feedback alerts */}
      {searchParams.booked && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 p-4 flex items-start gap-3 shadow-sm">
          <svg className="w-5 h-5 text-amc-green shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="font-bold text-sm sm:text-base">Appointment confirmed</p>
            <p className="text-xs sm:text-sm text-emerald-900 mt-0.5">
              Your slot is reserved. Please arrive 10 minutes before your scheduled time and bring your CNIC and any previous prescriptions.
            </p>
          </div>
        </div>
      )}

      {searchParams.error === "slot-taken" && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-950 p-4 flex items-start gap-3 shadow-sm">
          <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="font-bold text-sm sm:text-base">That time slot is already booked</p>
            <p className="text-xs sm:text-sm text-red-900 mt-0.5">
              Another patient has reserved that time with this doctor. Please select a different time or date.
            </p>
          </div>
        </div>
      )}

      {/* Booking form + patient guidance */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          action="/api/appointments/book"
          method="post"
          className="lg:col-span-7 bg-white rounded-2xl p-6 md:p-8 shadow-card border border-slate-200/80 space-y-5"
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-amc-green">Online Reservation</p>
            <h2 className="font-display text-2xl font-bold text-amc-navy mt-1">Patient &amp; Slot Details</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-amc-navy">
              Patient full name <span className="text-red-600">*</span>
              <input
                name="patientName"
                required
                placeholder="e.g. Muhammad Ali"
                className="mt-1.5 w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
              />
            </label>

            <label className="block text-sm font-semibold text-amc-navy">
              Mobile number <span className="text-red-600">*</span>
              <input
                name="phone"
                required
                placeholder="e.g. 0312-1234567"
                className="mt-1.5 w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-amc-navy">
            Select doctor <span className="text-red-600">*</span>
            <select
              name="doctorId"
              required
              defaultValue={preselectedDoctorId}
              className="mt-1.5 w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-normal bg-white focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
            >
              <option value="">Choose a specialist or general physician</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} &mdash; {d.department} ({pkr(d.fee)})
                </option>
              ))}
            </select>
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-amc-navy">
              Preferred date <span className="text-red-600">*</span>
              <input
                name="date"
                type="date"
                required
                min={minDate}
                defaultValue={minDate}
                className="mt-1.5 w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
              />
            </label>

            <label className="block text-sm font-semibold text-amc-navy">
              Preferred time slot <span className="text-red-600">*</span>
              <select
                name="time"
                required
                className="mt-1.5 w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-normal bg-white focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
              >
                <option value="">Select a time slot</option>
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
              No active doctors are currently listed for online slots. Please call Reception at {phone} to arrange a visit.
            </p>
          )}

          <button
            disabled={doctors.length === 0}
            className="w-full bg-amc-green text-white px-5 py-3 rounded-xl font-bold text-sm sm:text-base hover:bg-amc-dark transition shadow-soft disabled:opacity-50"
          >
            Confirm Appointment Booking
          </button>
        </form>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-amc-surface rounded-2xl p-6 border border-slate-200/80 space-y-4">
            <h2 className="font-display text-xl font-bold text-amc-navy">Before You Arrive</h2>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amc-light text-amc-dark text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span>Arrive 10 minutes ahead of your slot so Reception can confirm your patient record.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amc-light text-amc-dark text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span>Bring your CNIC and any recent lab reports or medicine strips you are taking.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amc-light text-amc-dark text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span>Standard clinic registration fee is Rs {regFee}, plus the selected doctor&apos;s consultation fee shown above.</span>
              </li>
            </ul>
          </div>

          <div className="bg-amc-navy text-white rounded-2xl p-6 space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">Clinic Schedule</p>
            <p className="text-sm font-semibold">Monday – Saturday: 9:00 AM – 6:00 PM</p>
            <p className="text-xs text-white/75">Sunday: Closed</p>
            <p className="text-xs text-white/80 pt-1">Address: {address}</p>
            <p className="text-xs text-white/80">
              Walking in just for a blood test or medicine? Visit our Laboratory or Pharmacy counter directly without booking a doctor slot.
            </p>
          </div>
        </aside>
      </div>

      {/* Upcoming appointments list */}
      <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-amc-navy">Scheduled Appointments</h2>
            <p className="text-xs text-slate-500 mt-0.5">Showing up to 30 upcoming and recent bookings.</p>
          </div>
        </div>

        {list.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No appointments booked yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Patient</th>
                  <th className="py-2.5 pr-4">Doctor</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-amc-navy">{a.patientName}</div>
                      <div className="text-xs text-slate-500">{a.phone}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-800">{a.doctor.name}</div>
                      <div className="text-xs text-slate-500">{a.doctor.department}</div>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-700">{a.date}</td>
                    <td className="py-3 pr-4 whitespace-nowrap font-semibold text-amc-navy">{a.time}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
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
                    <td className="py-3 text-right">
                      {a.status === "SCHEDULED" && (
                        <form action="/api/appointments/cancel" method="post">
                          <input type="hidden" name="id" value={a.id} />
                          <button className="text-xs font-bold text-red-600 hover:text-red-800 hover:underline">
                            Cancel
                          </button>
                        </form>
                      )}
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
