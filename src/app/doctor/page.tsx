import { prisma } from "@/lib/prisma";
import { saveConsultation } from "@/lib/actions";
import { pkr } from "@/lib/utils";
import { SPECIALITY_CATEGORIES, SPECIALITY_LAB_CATEGORIES } from "../../../prisma/catalogue";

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
      <p className="text-sm text-slate-600">Each doctor sees their own speciality medicines and tests first. Use “All medicines / tests” in the list to prescribe anything else. Prescribe a whole box/pack, or a number of loose tablets — the bill calculates box price for a box, and pack price ÷ tablets per pack for loose tablets.</p>
      {visits.length === 0 && <div className="bg-white rounded-xl p-4 shadow">No patients waiting for the doctor. Start a visit in Reception.</div>}
      {visits.map((v) => {
        const cats = SPECIALITY_CATEGORIES[v.doctor.department] || [];
        const labCats = SPECIALITY_LAB_CATEGORIES[v.doctor.department] || [];
        const relatedMeds = medicines.filter((m) => cats.includes(m.category));
        const otherMeds = medicines.filter((m) => !cats.includes(m.category));
        const relatedTests = labTests.filter((t) => labCats.includes(t.category));
        const otherTests = labTests.filter((t) => !labCats.includes(t.category));
        return (
          <form key={v.id} action={saveConsultation} className="bg-white rounded-xl p-4 shadow space-y-3">
            <input type="hidden" name="visitId" value={v.id} />
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-extrabold text-lg">{v.patient.name} <span className="text-sm font-normal text-slate-500">({v.patient.age} yrs, {v.patient.gender})</span></div>
                <div className="text-sm text-slate-600">Father: {v.patient.fatherName} &middot; Phone: {v.patient.phone} &middot; CNIC: {v.patient.cnic}</div>
                <div className="text-sm">Doctor: {v.doctor.name} &middot; {v.doctor.department} — {v.doctor.qualification}</div>
                <div className="text-sm text-slate-600">{v.doctor.about}</div>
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
              <h3 className="font-bold">Prescribe medicines — {v.doctor.department} related first (up to 5)</h3>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="grid grid-cols-2 md:grid-cols-6 gap-2 mt-1">
                  <select name={`medicineId${i}`} className="md:col-span-2 border rounded p-2">
                    <option value="">No medicine {i}</option>
                    <optgroup label={`Related to ${v.doctor.department}`}>
                      {relatedMeds.map((m) => (<option key={m.id} value={m.id}>{m.brandName} - {m.generic} {m.strength} - {pkr(m.price)} / {m.packSize}</option>))}
                    </optgroup>
                    <optgroup label="All other medicines">
                      {otherMeds.map((m) => (<option key={m.id} value={m.id}>{m.brandName} - {m.generic} {m.strength} - {pkr(m.price)} / {m.packSize}</option>))}
                    </optgroup>
                  </select>
                  <select name={`unit${i}`} className="border rounded p-2"><option value="TABLET">Tablets</option><option value="BOX">Whole box / pack</option></select>
                  <input name={`qty${i}`} type="number" defaultValue={1} min={1} placeholder="Qty" className="border rounded p-2" />
                  <input name={`dosage${i}`} placeholder="Dosage e.g. 1 tab, 3x/day" className="border rounded p-2" />
                  <input name={`duration${i}`} placeholder="Duration e.g. 5 days" className="border rounded p-2" />
                </div>
              ))}
              <input name="dosage" placeholder="General dosage note" className="w-full border rounded p-2 mt-1" />
            </div>

            <div>
              <h3 className="font-bold">Order lab tests — {v.doctor.department} related first</h3>
              <div className="flex flex-wrap gap-3 mt-1">
                {relatedTests.map((t) => (<label key={t.id} className="text-sm border rounded px-2 py-1 bg-emerald-50"><input type="checkbox" name="labTestId" value={t.id} /> {t.name} - {pkr(t.price)}</label>))}
              </div>
              <details className="mt-2"><summary className="text-sm font-bold cursor-pointer">Show all other tests ({otherTests.length})</summary>
                <div className="flex flex-wrap gap-3 mt-1">
                  {otherTests.map((t) => (<label key={t.id} className="text-sm border rounded px-2 py-1"><input type="checkbox" name="labTestId" value={t.id} /> {t.name} - {pkr(t.price)}</label>))}
                </div>
              </details>
            </div>

            <div className="grid md:grid-cols-2 gap-2 border rounded-lg p-3 bg-amber-50">
              <label className="text-sm">Advise concession / discount for Reception (PKR, 0 = none)
                <input name="concessionAdvice" type="number" defaultValue={0} min={0} className="w-full border rounded p-2" />
              </label>
              <label className="text-sm">Concession note
                <input name="concessionNote" placeholder="Why — e.g. poor patient, old patient" className="w-full border rounded p-2" />
              </label>
            </div>

            <div className="flex gap-2"><button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Save consultation</button></div>
          </form>
        );
      })}
    </div>
  );
}
