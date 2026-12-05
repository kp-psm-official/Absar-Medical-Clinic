import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import { SPECIALITY_CATEGORIES, SPECIALITY_LAB_CATEGORIES } from "../../../prisma/catalogue";
import MedicinePicker from "@/components/MedicinePicker";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

// Doctor portal. Medicines are picked through a search box (the
// catalogue holds 20,000+ DRAP-priced packs, so it is never loaded as
// one long list). Main doctors see ALL medicines and ALL lab tests.
// Other doctors see ONLY the medicines and tests of their own
// speciality — the "show all" list is hidden from them. Admin marks
// the main doctors in the Admin portal.
//
// A doctor who signs in with their own login (a Staff account linked
// to their Doctor record) sees only their own waiting patients here.
// Other signed-in staff (Reception, Admin, or an unlinked doctor
// account) see all waiting patients, as before.
export default async function DoctorPage() {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  let myDoctorId: number | null = null;
  if (session.role === "DOCTOR") {
    const me = await prisma.staff.findUnique({ where: { id: session.id }, select: { doctorId: true } });
    myDoctorId = me?.doctorId ?? null;
  }
  const visits = await prisma.visit.findMany({
    where: { status: "DOCTOR", ...(myDoctorId ? { doctorId: myDoctorId } : {}) },
    orderBy: { createdAt: "asc" },
    include: { patient: true, doctor: true },
  });
  const labTests = await prisma.labTest.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-4">
      <HmsNav role={session.role} />
      <h1 className="text-2xl font-extrabold text-amc-navy">Doctor</h1>
      <p className="text-sm text-slate-600">Search for a medicine by name or formula to prescribe it. The price and pack are shown as you choose. Prescribe a whole box or pack, or a number of loose tablets. The bill charges the box price for a box, and the pack price divided by tablets per pack for loose tablets. Main doctors can prescribe any medicine and order any test. Other doctors see only the medicines and tests of their own speciality.</p>
      {visits.length === 0 && <div className="bg-white rounded-xl p-4 shadow">No patients are waiting to see the doctor right now. Please start a visit at Reception.</div>}
      {visits.map((v) => {
        const cats = SPECIALITY_CATEGORIES[v.doctor.department] || [];
        const labCats = SPECIALITY_LAB_CATEGORIES[v.doctor.department] || [];
        const isMain = v.doctor.mainDoctor;
        const relatedTests = isMain ? labTests : labTests.filter((t) => labCats.includes(t.category));
        const otherTests = isMain ? [] : labTests.filter((t) => !labCats.includes(t.category));
        return (
          <form key={v.id} action="/api/doctor/consultation" method="post" className="bg-white rounded-xl p-4 shadow space-y-3">
            <input type="hidden" name="visitId" value={v.id} />
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-extrabold text-lg">{v.patient.name} <span className="text-sm font-normal text-slate-500">({v.patient.age} yrs, {v.patient.gender})</span></div>
                <div className="text-sm text-slate-600">Father: {v.patient.fatherName} &middot; Phone: {v.patient.phone} &middot; CNIC: {v.patient.cnic}</div>
                <div className="text-sm">Doctor: {v.doctor.name} &middot; {v.doctor.department} — {v.doctor.qualification}{isMain && <span className="ml-2 text-xs font-bold text-amc-dark bg-emerald-100 px-2 py-0.5 rounded-full">Main doctor — all medicines &amp; tests</span>}</div>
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
              <h3 className="font-bold">Prescribe medicines {isMain ? "(all medicines)" : `— ${v.doctor.department} only`} (up to 5)</h3>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="grid grid-cols-2 md:grid-cols-6 gap-2 mt-1 items-start">
                  <div className="md:col-span-2">
                    <MedicinePicker name={`medicineId${i}`} categories={isMain ? undefined : cats} placeholder={`Medicine ${i} — type name or formula…`} />
                  </div>
                  <select name={`unit${i}`} className="border rounded p-2"><option value="TABLET">Tablets</option><option value="BOX">Whole box / pack</option></select>
                  <input name={`qty${i}`} type="number" defaultValue={1} min={1} placeholder="Qty" className="border rounded p-2" />
                  <input name={`dosage${i}`} placeholder="Dosage e.g. 1 tab, 3x/day" className="border rounded p-2" />
                  <input name={`duration${i}`} placeholder="Duration e.g. 5 days" className="border rounded p-2" />
                </div>
              ))}
              <input name="dosage" placeholder="General dosage note" className="w-full border rounded p-2 mt-1" />
            </div>

            <div>
              <h3 className="font-bold">Order lab tests {isMain ? "(all tests)" : `— ${v.doctor.department} only`}</h3>
              <div className="flex flex-wrap gap-3 mt-1">
                {relatedTests.map((t) => (<label key={t.id} className="text-sm border rounded px-2 py-1 bg-emerald-50"><input type="checkbox" name="labTestId" value={t.id} /> {t.name} - {pkr(t.price)}</label>))}
              </div>
              {relatedTests.length === 0 && <p className="text-sm text-slate-500 mt-1">No tests have been added for this speciality yet. The admin can add them in the Admin portal.</p>}
              {!isMain && otherTests.length > 0 && (
                <p className="text-xs text-slate-500 mt-2">Only your speciality&apos;s tests are shown here. Main doctors can order any test.</p>
              )}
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
