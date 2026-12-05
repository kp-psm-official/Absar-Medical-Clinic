import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { pkr, TIME_SLOTS, todayStr } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import { getDepartmentStatus, getDepartmentStatuses, isBookable } from "@/lib/departments";

export const dynamic = "force-dynamic";

export default async function Appointments({
  searchParams,
}: {
  searchParams: { booked?: string; cancelled?: string; error?: string; doctorId?: string; ref?: string };
}) {
  const session = getStaffSession();

  const [doctors, settings, staffList] = await Promise.all([
    prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.clinicSetting.findMany(),
    session
      ? prisma.appointment.findMany({
          orderBy: [{ date: "asc" }, { time: "asc" }],
          take: 30,
          include: { doctor: true },
        })
      : Promise.resolve([]),
  ]);

  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0315-8306278");
  const address = get("clinicAddress", "Shereen Khan Chowk, Rustam, District Mardan");
  const regFee = get("registrationFee", "200");
  const statuses = getDepartmentStatuses(settings);
  const gynActive = isBookable(statuses["Gynecology"]);

  const bookableDoctors = doctors.filter((d) => isBookable(getDepartmentStatus(d.department, statuses)));

  const preselectedDoctorId =
    bookableDoctors.some((d) => String(d.id) === searchParams.doctorId)
      ? searchParams.doctorId || ""
      : "";
  const minDate = todayStr();

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
            &larr; Back to Home
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy mt-1">
            Book an Appointment
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Reserve your preferred doctor, date, and time slot. Call Reception at{" "}
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-amc-green hover:underline">
              {phone}
            </a>{" "}
            if you need assistance.
          </p>
        </div>
      </div>

      {searchParams.booked && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 p-4 text-sm space-y-1">
          <div className="font-bold">
            Appointment confirmed{searchParams.ref ? ` — Reference #${searchParams.ref}` : ""}
          </div>
          <p>
            Please arrive 10 minutes before your slot and bring your CNIC. Keep your Reference #{searchParams.ref || "ID"} if you ever need to cancel.
          </p>
        </div>
      )}

      {searchParams.cancelled && (
        <div className="rounded-xl bg-slate-100 border border-slate-300 text-slate-800 p-4 text-sm font-semibold">
          Your appointment has been cancelled.
        </div>
      )}

      {searchParams.error === "slot-taken" && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-950 p-4 text-sm font-semibold">
          That time slot is already booked for this doctor. Please choose another time or date.
        </div>
      )}

      {(searchParams.error === "unavailable" || searchParams.error === "gynecology-coming-soon") && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 text-amber-950 p-4 text-sm font-semibold">
          That department or doctor is currently unavailable for online booking.
        </div>
      )}

      {searchParams.error === "past-date" && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-950 p-4 text-sm font-semibold">
          Please select today or a future date for your appointment.
        </div>
      )}

      {(searchParams.error === "cancel-mismatch" || searchParams.error === "not-found" || searchParams.error === "not-yours") && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-950 p-4 text-sm font-semibold">
          Could not cancel: please enter both your exact Reference # and the phone number used when booking.
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          action="/api/appointments/book"
          method="post"
          className="lg:col-span-7 bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-4"
        >
          <h2 className="font-bold text-lg text-amc-navy">Patient &amp; Slot Details</h2>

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
            Doctor &amp; Department *
            <select
              name="doctorId"
              required
              defaultValue={preselectedDoctorId}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-normal bg-white focus:outline-none focus:ring-2 focus:ring-amc-green"
            >
              <option value="">Select active doctor</option>
              {bookableDoctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} &mdash; {d.department} ({pkr(d.fee)})
                </option>
              ))}
            </select>
          </label>

          {!gynActive && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
              <strong>Note:</strong> Gynecology is <strong>COMING SOON</strong> and unavailable for online booking until the specialist officially joins.
            </div>
          )}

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

          {bookableDoctors.length === 0 && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              No active doctors are currently listed for online booking. Call {phone}.
            </p>
          )}

          <button
            disabled={bookableDoctors.length === 0}
            className="w-full bg-amc-green text-white px-5 py-3 rounded-lg font-bold text-sm sm:text-base hover:bg-amc-dark transition disabled:opacity-50"
          >
            Confirm Appointment
          </button>
        </form>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-3 text-sm text-slate-700">
            <h2 className="font-bold text-lg text-amc-navy">Before Your Visit</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Arrive 10 minutes before your slot so Reception can confirm your patient record.</li>
              <li>Bring your CNIC and any previous prescriptions or laboratory reports.</li>
              <li>Clinic registration fee is Rs {regFee}, plus the doctor&apos;s consultation fee shown above.</li>
              <li>OPD hours: Mon &ndash; Sat, 9:00 AM &ndash; 6:00 PM (Sunday closed).</li>
              <li>Location: {address}.</li>
            </ul>
          </div>

          {!session && (
            <form
              action="/api/appointments/cancel"
              method="post"
              className="bg-white rounded-xl p-5 border border-slate-200 space-y-3"
            >
              <h3 className="font-bold text-base text-amc-navy">Cancel Your Booking</h3>
              <p className="text-xs text-slate-600">
                For patient privacy, upcoming schedules are hidden from public view. To cancel your own slot, enter your Reference # and phone number.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  name="id"
                  type="number"
                  required
                  placeholder="Reference #"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  name="phone"
                  required
                  placeholder="Phone number"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <button className="w-full border border-red-300 text-red-700 hover:bg-red-50 px-4 py-2 rounded-lg font-bold text-xs sm:text-sm transition">
                Cancel My Appointment
              </button>
            </form>
          )}
        </aside>
      </div>

      {/* Staff-only full appointment schedule (protects patient PII publicly) */}
      {session && (
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-bold text-lg text-amc-navy">Upcoming Clinic Schedule (Staff View)</h2>
            <Link href="/reception" className="text-xs font-bold text-amc-green hover:underline">
              Manage &amp; Check-In at Reception &rarr;
            </Link>
          </div>
          {staffList.length === 0 ? (
            <p className="text-sm text-slate-500">No appointments booked yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-4">Ref</th>
                    <th className="py-2 pr-4">Patient</th>
                    <th className="py-2 pr-4">Doctor</th>
                    <th className="py-2 pr-4">Date &amp; Time</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffList.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-4 font-bold text-slate-500">#{a.id}</td>
                      <td className="py-2.5 pr-4">
                        <div className="font-semibold text-amc-navy">{a.patientName}</div>
                        <div className="text-xs text-slate-500">{a.phone}</div>
                      </td>
                      <td className="py-2.5 pr-4">{a.doctor.name}</td>
                      <td className="py-2.5 pr-4 font-semibold">{a.date} &middot; {a.time}</td>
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
          )}
        </div>
      )}
    </div>
  );
}
