import { prisma } from "@/lib/prisma";
import { registerPatient, startVisit } from "@/lib/actions";

export const dynamic = "force-dynamic";

export default async function Reception({
  searchParams,
}: {
  searchParams: { q?: string; patient?: string };
}) {
  const q = searchParams.q || "";
  const patients = await prisma.patient.findMany({
    where: q
      ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { cnic: { contains: q } }] }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const doctors = await prisma.doctor.findMany({ where: { active: true } });
  const appointments = await prisma.appointment.findMany({
    where: { status: "SCHEDULED" },
    orderBy: [{ date: "asc" }, { time: "asc" }],
    take: 20,
    include: { doctor: true },
  });
  const selectedId = searchParams.patient ? parseInt(searchParams.patient, 10) : null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Reception</h1>
      <p className="text-sm text-slate-600">Register a patient, search an old patient, then start a visit. A returning patient is never registered twice.</p>

      <div className="grid md:grid-cols-2 gap-4">
        <form action={registerPatient} className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold">1. Register new patient</h2>
          <input name="name" required placeholder="Full name *" className="w-full border rounded p-2" />
          <input name="fatherName" placeholder="Father name" className="w-full border rounded p-2" />
          <div className="grid grid-cols-2 gap-2">
            <input name="cnic" placeholder="CNIC e.g. 16101-1234567-1" className="border rounded p-2" />
            <input name="phone" required placeholder="Phone * e.g. 0312-1234567" className="border rounded p-2" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input name="age" type="number" placeholder="Age" className="border rounded p-2" />
            <select name="gender" className="border rounded p-2">
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          <input name="address" placeholder="Address" className="w-full border rounded p-2" />
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold w-full">Register patient</button>
        </form>

        <div className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold">2. Search patient / start a visit</h2>
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Search name, phone or CNIC" className="flex-1 border rounded p-2" />
            <button className="bg-amc-navy text-white px-3 rounded font-bold">Search</button>
          </form>
          <form action={startVisit} className="space-y-2">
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
            <p className="text-xs text-slate-500">Consultation fee is taken from the doctor (Setup). It is added on the bill, not here.</p>
            <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold w-full">Start visit - send to Doctor</button>
          </form>
          {patients.length === 0 && <p className="text-sm text-slate-500">No patients found.</p>}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Today&apos;s booked appointments (check in from here)</h2>
        {appointments.length === 0 ? (
          <p className="text-sm text-slate-500">No booked appointments. Book one in Appointments.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-2 justify-between border-b py-1">
                <span>{a.patientName} - {a.phone}</span>
                <span>{a.doctor.name} &middot; {a.date} {a.time}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-slate-500 mt-2">To check in an appointment patient: first register them if new, then start a visit and pick the same doctor.</p>
      </div>
    </div>
  );
}
