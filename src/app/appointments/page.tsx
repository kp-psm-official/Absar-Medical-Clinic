import { prisma } from "@/lib/prisma";
import { TIME_SLOTS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Appointments({
  searchParams,
}: {
  searchParams: { booked?: string; error?: string };
}) {
  const doctors = await prisma.doctor.findMany({ where: { active: true } });
  const list = await prisma.appointment.findMany({
    orderBy: [{ date: "asc" }, { time: "asc" }],
    take: 30,
    include: { doctor: true },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Book an Appointment</h1>
      <p className="text-sm text-slate-600">Choose your doctor, pick a date and time, and your appointment is set. Each doctor sees one patient per time slot, so the time you choose is reserved for you.</p>
      {searchParams.booked && <div className="bg-emerald-100 text-emerald-900 p-3 rounded font-bold">Your appointment is booked. Please arrive on time and bring your CNIC.</div>}
      {searchParams.error === "slot-taken" && <div className="bg-red-100 text-red-900 p-3 rounded font-bold">That time is already taken for this doctor. Please choose another time.</div>}

      <form action="/api/appointments/book" method="post" className="bg-white rounded-xl p-4 shadow space-y-2 max-w-xl">
        <h2 className="font-bold">Book an appointment</h2>
        <input name="patientName" required placeholder="Patient full name *" className="w-full border rounded p-2" />
        <input name="phone" required placeholder="Phone *" className="w-full border rounded p-2" />
        <select name="doctorId" required className="w-full border rounded p-2">
          <option value="">Select doctor</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>{d.name} - {d.department} (Rs {d.fee})</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input name="date" type="date" required className="border rounded p-2" />
          <select name="time" required className="border rounded p-2">
            <option value="">Select time</option>
            {TIME_SLOTS.map((t) => (<option key={t} value={t}>{t}</option>))}
          </select>
        </div>
        <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold w-full">Book appointment</button>
      </form>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Upcoming appointments</h2>
        {list.length === 0 ? (
          <p className="text-sm text-slate-500">No appointments booked yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b"><th className="py-1">Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="border-b">
                  <td className="py-1">{a.patientName}<br /><span className="text-slate-500">{a.phone}</span></td>
                  <td>{a.doctor.name}</td>
                  <td>{a.date}</td>
                  <td>{a.time}</td>
                  <td>{a.status}</td>
                  <td>
                    {a.status === "SCHEDULED" && (
                      <form action="/api/appointments/cancel" method="post">
                        <input type="hidden" name="id" value={a.id} />
                        <button className="text-red-600 font-bold">Cancel</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
