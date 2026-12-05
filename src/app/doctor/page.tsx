import { prisma } from "@/lib/prisma";
import { saveConsultation, moveVisitToBilling } from "@/lib/actions";
import { pkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DoctorPage() {
  const visits = await prisma.visit.findMany({
    where: { status: "DOCTOR" },
    orderBy: { createdAt: "asc" },
    include: { patient: true, doctor: true },
  });
  const medicines = await prisma.medicine.findMany({ orderBy: { brandName: "asc" } });
  const labTests = await prisma.labTest.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Doctor</h1>
      <p className="text-sm text-slate-600">Waiting patients, in order. Fill the consultation, prescribe medicines, order lab tests, then press Save. If lab tests are ordered the patient goes to Laboratory, otherwise straight to Billing.</p>
      {visits.length === 0 && <div className="bg-white rounded-xl p-4 shadow">No patients waiting for the doctor. Start a visit in Reception.</div>}
      {visits.map((v) => (
        <form key={v.id} action={saveConsultation} className="bg-white rounded-xl p-4 shadow space-y-3">
          <input type="hidden" name="visitId" value={v.id} />
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <div className="font-extrabold text-lg">{v.patient.name} <span className="text-sm font-normal text-slate-500">({v.patient.age} yrs, {v.patient.gender})</span></div>
              <div className="text-sm text-slate-600">Father: {v.patient.fatherName} &middot; Phone: {v.patient.phone} &middot; CNIC: {v.patient.cnic}</div>
              <div className="text-sm">Doctor: {v.doctor.name} &middot; {v.doctor.department}</div>
            </div>
            <div className="text-sm text-slate-500">Visit #{v.id} &middot; {v.createdAt.toLocaleString()}</div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <label className="text-sm">BP <input name="bp" placeholder="120/80" className="w-full border rounded p-2" /></label>
            <label className="text-sm">Heart rate <input name="hr" placeholder="72" className="w-full border rounded p-2" /></label>
            <label className="text-sm">Temperature <input name="temp" placeholder="98.6 F" className="w-full border rounded p-2" /></label>
            <label className="text-sm">SpO2 % <input name="spo2" placeholder="98" className="w-full border rounded p-2" /></label>
          </div>
          <textarea name="symptoms" placeholder="Symptoms" className="w-full border rounded p-2" rows={2} />
          <textarea name="diagnosis" placeholder="Diagnosis" className="w-full border rounded p-2" rows={2} />

          <div>
            <h3 className="font-bold">Prescribe medicines (up to 3 per visit here, add more in Setup if needed)</h3>
            {[1, 2, 3].map((i) => (
              <div key={i} className="grid grid-cols-3 gap-2 mt-1">
                <select name={`medicineId${i}`} className="col-span-2 border rounded p-2">
                  <option value="">No medicine {i}</option>
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>{m.brandName} - {m.generic} {m.strength} - {pkr(m.price)} (stock {m.stock})</option>
                  ))}
                </select>
                <input name={`qty${i}`} type="number" defaultValue={1} min={1} placeholder="Qty" className="border rounded p-2" />
              </div>
            ))}
            <input name="dosage" placeholder="Dosage note, e.g. 1 tablet, 3 times a day after food" className="w-full border rounded p-2 mt-1" />
          </div>

          <div>
            <h3 className="font-bold">Order lab tests</h3>
            <div className="flex flex-wrap gap-3 mt-1">
              {labTests.map((t) => (
                <label key={t.id} className="text-sm border rounded px-2 py-1">
                  <input type="checkbox" name="labTestId" value={t.id} /> {t.name} - {pkr(t.price)}
                </label>
              ))}
            </div>
            {labTests.length === 0 && <p className="text-sm text-slate-500">No lab tests yet. Add them in Setup.</p>}
          </div>

          <div className="flex gap-2">
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Save consultation</button>
          </div>
        </form>
      ))}

      {visits.length > 0 && (
        <div className="text-xs text-slate-500">If a patient needs no lab test and no prescription, use Save consultation with empty medicines and no lab test, and they will go to Billing.</div>
      )}
      <div className="hidden"><form action={moveVisitToBilling}><input type="hidden" name="visitId" value="0" /></form></div>
    </div>
  );
}
