import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pkr, todayStr } from "@/lib/utils";
import { getActiveStaffRecord } from "@/lib/session";
import { canAccessPortal } from "@/lib/rbac";
import {
  DOCTOR_AWAITING_LAB_STATUSES,
  LAB_ORDER_STATUS_LABELS,
  RECALL_STATUS_LABELS,
  visitStatusBadgeClass,
  visitStatusLabel,
} from "@/lib/workflow";
import { writeAuditLog } from "@/lib/audit";
import { SPECIALITY_CATEGORIES, SPECIALITY_LAB_CATEGORIES } from "../../../prisma/catalogue";
import MedicinePicker from "@/components/MedicinePicker";
import HmsNav from "@/components/HmsNav";
import DeptNotifications from "@/components/DeptNotifications";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

const REVIEW_STATUSES = ["RESULTS_RELEASED", "AWAITING_DOCTOR_REVIEW"];
const CONSULT_STATUSES = ["DOCTOR", "WAITING_FOR_DOCTOR", "CONSULTATION_IN_PROGRESS", "FOLLOW_UP_REQUIRED"];

export default async function DoctorPage({
  searchParams,
}: {
  searchParams: {
    saved?: string;
    sentToBilling?: string;
    recallCreated?: string;
    patientQ?: string;
    patientId?: string;
  };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!canAccessPortal(staff, "doctor")) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Doctor Clinical Portal"
        allowedRolesText="Super Administrator or Doctor"
      />
    );
  }

  const myDoctorId = staff.role === "DOCTOR" ? staff.doctorId : null;
  const patientQ = (searchParams.patientQ || "").trim();
  const selectedPatientId = searchParams.patientId ? parseInt(searchParams.patientId, 10) || null : null;

  const visitInclude = {
    patient: true,
    doctor: true,
    prescriptions: { include: { medicine: true }, orderBy: { id: "asc" as const } },
    labOrders: { include: { labTest: true, results: { orderBy: { id: "asc" as const } } }, orderBy: { id: "asc" as const } },
  };

  const [
    readyForReviewVisits,
    waitingVisits,
    awaitingLabVisits,
    labTests,
    doctors,
    searchedPatients,
    viewedPatient,
  ] = await Promise.all([
    prisma.visit.findMany({
      where: { status: { in: REVIEW_STATUSES }, ...(myDoctorId ? { doctorId: myDoctorId } : {}) },
      orderBy: { createdAt: "asc" },
      include: visitInclude,
    }),
    prisma.visit.findMany({
      where: { status: { in: CONSULT_STATUSES }, ...(myDoctorId ? { doctorId: myDoctorId } : {}) },
      orderBy: { createdAt: "asc" },
      include: visitInclude,
    }),
    prisma.visit.findMany({
      where: { status: { in: DOCTOR_AWAITING_LAB_STATUSES }, ...(myDoctorId ? { doctorId: myDoctorId } : {}) },
      orderBy: { createdAt: "asc" },
      include: {
        patient: true,
        doctor: true,
        labOrders: { include: { labTest: true }, orderBy: { id: "asc" } },
      },
    }),
    prisma.labTest.findMany({ orderBy: { name: "asc" } }),
    prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    patientQ
      ? prisma.patient.findMany({
          where: {
            OR: [
              { name: { contains: patientQ, mode: "insensitive" } },
              { fatherName: { contains: patientQ, mode: "insensitive" } },
              { phone: { contains: patientQ } },
              { cnic: { contains: patientQ } },
              { address: { contains: patientQ, mode: "insensitive" } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 15,
        })
      : prisma.patient.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    selectedPatientId
      ? prisma.patient.findUnique({
          where: { id: selectedPatientId },
          include: {
            visits: {
              orderBy: { createdAt: "desc" },
              take: 15,
              include: {
                doctor: true,
                prescriptions: { include: { medicine: true } },
                labOrders: { include: { labTest: true, results: true } },
                bill: true,
              },
            },
            recalls: { orderBy: { createdAt: "desc" }, take: 10, include: { doctor: true } },
          },
        })
      : Promise.resolve(null),
  ]);

  if (viewedPatient) {
    await writeAuditLog({
      user: staff,
      action: "DOCTOR_PATIENT_PROFILE_VIEWED",
      entityType: "Patient",
      entityId: viewedPatient.id,
      patientId: viewedPatient.id,
    });
  }

  const queueVisits = [...readyForReviewVisits, ...waitingVisits];

  return (
    <div className="space-y-5">
      <HmsNav staff={staff} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-amc-navy">Doctor Clinical &amp; EMR Portal</h1>
          <p className="text-sm text-slate-600">
            Consultations, electronic medical records, finalized prescriptions, lab review, full patient lookup, and recalls.
          </p>
        </div>
        <a href="#patient-lookup" className="bg-amc-navy text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-amc-dark transition">
          Search All Clinic Patients &amp; Recall
        </a>
      </div>

      <DeptNotifications dept="DOCTOR" backPath="/doctor" />

      {searchParams.saved && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Consultation saved and forwarded to next department queue.
        </div>
      )}
      {searchParams.sentToBilling && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Visit finalized and forwarded to Reception Billing.
        </div>
      )}
      {searchParams.recallCreated && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Patient recall request created and sent to Reception.
        </div>
      )}

      {/* Stage Overview Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-sky-900">{readyForReviewVisits.length}</div>
          <div className="text-xs font-bold text-sky-900">Ready for Lab Review</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-emerald-950">{waitingVisits.length}</div>
          <div className="text-xs font-bold text-emerald-900">Waiting / In Consultation</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
          <div className="text-2xl font-extrabold text-amber-950">{awaitingLabVisits.length}</div>
          <div className="text-xs font-bold text-amber-900">Awaiting Laboratory Results</div>
        </div>
      </div>

      {queueVisits.length === 0 && (
        <div className="bg-white rounded-xl p-5 shadow text-sm text-slate-600">
          No patients are currently waiting for consultation or lab review. You can still look up any registered clinic patient below.
        </div>
      )}

      {/* Active Consultations & Lab Reviews */}
      {queueVisits.map((v) => {
        const cats = SPECIALITY_CATEGORIES[v.doctor.department] || [];
        const labCats = SPECIALITY_LAB_CATEGORIES[v.doctor.department] || [];
        const isMain = v.doctor.mainDoctor;
        const relatedTests = isMain ? labTests : labTests.filter((t) => labCats.includes(t.category));
        const otherTests = isMain ? [] : labTests.filter((t) => !labCats.includes(t.category));
        const isLabReview = REVIEW_STATUSES.includes(v.status);

        return (
          <div key={v.id} className="bg-white rounded-xl p-4 sm:p-5 shadow border border-slate-200 space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between gap-2 border-b pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-lg text-amc-navy">{v.patient.name}</span>
                  <span className="text-sm text-slate-500">({v.patient.age} yrs, {v.patient.gender})</span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${visitStatusBadgeClass(v.status)}`}>
                    {visitStatusLabel(v.status)}
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Father: {v.patient.fatherName || "-"} &middot; Phone: {v.patient.phone} &middot; CNIC: {v.patient.cnic || "-"}
                  {v.visitReason ? ` · Check-in reason: ${v.visitReason}` : ""}
                </div>
                <div className="text-xs text-slate-700 mt-0.5">
                  Doctor: <b>{v.doctor.name}</b> ({v.doctor.department}) &mdash; {v.doctor.qualification}
                  {isMain && (
                    <span className="ml-2 text-xs font-bold text-amc-dark bg-emerald-100 px-2 py-0.5 rounded-full">
                      Main doctor — all medicines &amp; tests
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right text-xs space-y-1">
                <div className="text-slate-500">Visit #{v.id} &middot; {v.createdAt.toLocaleString()}</div>
                <div className="flex gap-2 justify-end">
                  <Link href={`/doctor?patientId=${v.patientId}#patient-lookup`} className="text-amc-dark font-bold underline">
                    Full Patient History
                  </Link>
                  {v.labOrders.length > 0 && (
                    <Link href={`/lab-report/${v.id}`} className="text-amc-navy font-bold underline">
                      Lab Report
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Allergies & Chronic History Alert */}
            {(v.patient.allergies || v.patient.medicalHistory) && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-950">
                {v.patient.allergies && <div><b>Known Allergies:</b> {v.patient.allergies}</div>}
                {v.patient.medicalHistory && <div><b>Past / Chronic Conditions:</b> {v.patient.medicalHistory}</div>}
              </div>
            )}

            {/* Released Lab Results Panel (when returning from lab or already tested) */}
            {v.labOrders.length > 0 && (
              <div className={`rounded-lg p-3 border space-y-2 ${isLabReview ? "bg-sky-50 border-sky-300" : "bg-slate-50 border-slate-200"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-amc-navy">Laboratory Orders &amp; Verified Results ({v.labOrders.length})</h3>
                  {isLabReview && (
                    <form action="/api/doctor/move-to-billing" method="post">
                      <input type="hidden" name="visitId" value={v.id} />
                      <button className="bg-amc-navy text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition">
                        Approve Results &amp; Forward to Billing &rarr;
                      </button>
                    </form>
                  )}
                </div>
                <div className="space-y-2 text-xs">
                  {v.labOrders.map((o) => (
                    <div key={o.id} className="bg-white border rounded p-2">
                      <div className="flex flex-wrap justify-between gap-2 font-bold">
                        <span>{o.labTest.name} ({o.priority})</span>
                        <span>{LAB_ORDER_STATUS_LABELS[o.status] || o.status}</span>
                      </div>
                      {o.sampleId && <div className="text-slate-500">Sample: {o.sampleId} ({o.sampleType})</div>}
                      {o.rejectionReason && <div className="text-red-700 font-semibold">Rejected: {o.rejectionReason}</div>}
                      {o.results.length > 0 ? (
                        <div className="grid sm:grid-cols-2 gap-1 mt-1">
                          {o.results.map((r) => (
                            <div key={r.id} className="text-slate-700">
                              {r.parameter}: <b>{r.result || "—"}</b> {r.unit} <span className="text-slate-400">({r.normalRange})</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        o.result && <div className="mt-1">Result: <b>{o.result}</b></div>
                      )}
                      {o.observations && <div className="text-slate-600 mt-1">Lab observations: {o.observations}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Existing Prescriptions on Visit (outside consultation form to avoid nested forms) */}
            {v.prescriptions.length > 0 && (
              <div className="border rounded-lg p-3 bg-slate-50 space-y-2">
                <h3 className="font-bold text-sm text-amc-navy">Current Prescriptions on Visit ({v.prescriptions.length})</h3>
                <div className="space-y-2">
                  {v.prescriptions.map((item) => (
                    <div key={item.id} className="bg-white border rounded p-2 text-xs space-y-1.5">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <b>{item.medicine.brandName}</b> ({item.medicine.generic} {item.medicine.strength}) &mdash; {item.qty} {item.unit === "BOX" ? "box" : "tabs"} &middot; {pkr(item.price * item.qty)}
                          <span className={`ml-2 px-2 py-0.5 rounded-full font-bold ${item.unavailable ? "bg-red-100 text-red-900" : item.finalized ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
                            {item.unavailable ? "PHARMACY UNAVAILABLE" : item.finalized ? "Finalized" : "Draft"}
                          </span>
                          {item.dispensed && <span className="ml-1 text-emerald-700 font-bold">(Dispensed {item.dispensedQty})</span>}
                        </div>
                        {!item.dispensed && (
                          <form action="/api/doctor/remove-prescription" method="post">
                            <input type="hidden" name="itemId" value={item.id} />
                            <button className="text-red-600 font-bold hover:underline">Remove</button>
                          </form>
                        )}
                      </div>
                      {item.unavailable && (
                        <div className="text-red-700 font-semibold">
                          Pharmacy Flag: {item.unavailableNote || "Medicine out of stock — prescribe alternative below."}
                        </div>
                      )}
                      {!item.finalized && !item.dispensed && (
                        <form action="/api/doctor/finalize-prescription" method="post" className="flex flex-wrap gap-1.5 items-center pt-1">
                          <input type="hidden" name="itemId" value={item.id} />
                          <input name="dosage" defaultValue={item.dosage} placeholder="Dosage" className="border rounded p-1 w-28" />
                          <input name="frequency" defaultValue={item.frequency} placeholder="Frequency" className="border rounded p-1 w-28" />
                          <input name="duration" defaultValue={item.duration} placeholder="Duration" className="border rounded p-1 w-24" />
                          <input name="instructions" defaultValue={item.instructions} placeholder="Instructions" className="border rounded p-1 flex-1 min-w-[140px]" />
                          <button className="bg-amc-green text-white px-2.5 py-1 rounded font-bold">Finalize Item</button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Main EMR Consultation & Ordering Form */}
            <form action="/api/doctor/consultation" method="post" className="space-y-3">
              <input type="hidden" name="visitId" value={v.id} />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <label className="text-xs font-semibold text-slate-600">BP
                  <input name="bp" defaultValue={v.bp} placeholder="120/80" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Heart Rate
                  <input name="hr" defaultValue={v.hr} placeholder="72 bpm" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Temperature
                  <input name="temp" defaultValue={v.temp} placeholder="98.6 F" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
                <label className="text-xs font-semibold text-slate-600">SpO2 %
                  <input name="spo2" defaultValue={v.spo2} placeholder="98%" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
              </div>

              <div className="grid md:grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-600 block">Patient Allergies (updates master profile)
                  <input name="patientAllergies" defaultValue={v.patient.allergies} placeholder="e.g. Penicillin, NSAIDs, None known" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Chronic / Medical History (updates master profile)
                  <input name="patientMedicalHistory" defaultValue={v.patient.medicalHistory} placeholder="e.g. Diabetes Type II, Hypertension" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
              </div>

              <div className="grid md:grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-600 block">Chief Complaints &amp; Symptoms
                  <textarea name="symptoms" defaultValue={v.symptoms} placeholder="Presenting complaints, duration, severity" className="w-full border rounded p-2 text-sm mt-0.5" rows={2} />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">History &amp; Physical Examination Findings
                  <textarea name="examFindings" defaultValue={v.examFindings} placeholder="Physical examination findings" className="w-full border rounded p-2 text-sm mt-0.5" rows={2} />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Relevant History Note (Visit)
                  <textarea name="medicalHistoryNote" defaultValue={v.medicalHistoryNote} placeholder="Visit-specific history context" className="w-full border rounded p-2 text-sm mt-0.5" rows={2} />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Clinical Assessment
                  <textarea name="clinicalAssessment" defaultValue={v.clinicalAssessment} placeholder="Differential & clinical impression" className="w-full border rounded p-2 text-sm mt-0.5" rows={2} />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Final Diagnosis
                  <textarea name="diagnosis" defaultValue={v.diagnosis} placeholder="Confirmed or provisional diagnosis" className="w-full border rounded p-2 text-sm mt-0.5" rows={2} />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Treatment Plan
                  <textarea name="treatmentPlan" defaultValue={v.treatmentPlan} placeholder="Medication plan, monitoring, counseling" className="w-full border rounded p-2 text-sm mt-0.5" rows={2} />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Clinical Notes
                  <input name="clinicalNotes" defaultValue={v.clinicalNotes} placeholder="Internal clinical notes" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
                <label className="text-xs font-semibold text-slate-600 block">Follow-up Instructions
                  <input name="followUpInstructions" defaultValue={v.followUpInstructions} placeholder="e.g. Return in 7 days or with CBC" className="w-full border rounded p-2 text-sm mt-0.5" />
                </label>
              </div>

              {/* Add Medicines */}
              <div className="border-t pt-3">
                <h3 className="font-bold text-sm text-amc-navy">
                  Add Prescription Medicines {isMain ? "(all medicines)" : `— ${v.doctor.department} only`} (up to 5 per save)
                </h3>
                <div className="space-y-2 mt-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="grid grid-cols-2 md:grid-cols-8 gap-1.5 items-start bg-slate-50 p-2 rounded-lg">
                      <div className="col-span-2 md:col-span-2">
                        <MedicinePicker
                          name={`medicineId${i}`}
                          categories={isMain ? undefined : cats}
                          placeholder={`Medicine ${i} — name or formula…`}
                        />
                      </div>
                      <select name={`unit${i}`} className="border rounded p-2 text-xs bg-white">
                        <option value="TABLET">Tablets</option>
                        <option value="BOX">Box / Pack</option>
                      </select>
                      <input name={`qty${i}`} type="number" defaultValue={1} min={1} placeholder="Qty" className="border rounded p-2 text-xs bg-white" />
                      <input name={`dosage${i}`} placeholder="Dosage (1 tab)" className="border rounded p-2 text-xs bg-white" />
                      <input name={`frequency${i}`} placeholder="Freq (BID/TID)" className="border rounded p-2 text-xs bg-white" />
                      <input name={`duration${i}`} placeholder="Duration (5d)" className="border rounded p-2 text-xs bg-white" />
                      <input name={`instructions${i}`} placeholder="Instructions / route" className="border rounded p-2 text-xs bg-white" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Order Laboratory Tests */}
              <div className="border-t pt-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-amc-navy">
                    Order Laboratory Tests {isMain ? "(all tests)" : `— ${v.doctor.department} only`}
                  </h3>
                  <div className="flex flex-wrap gap-2 items-center">
                    <select name="labPriority" defaultValue="ROUTINE" className="border rounded p-1.5 text-xs bg-white">
                      <option value="ROUTINE">Priority: Routine</option>
                      <option value="URGENT">Priority: URGENT</option>
                    </select>
                    <input name="labClinicalNotes" placeholder="Clinical indication for lab" className="border rounded p-1.5 text-xs w-56 bg-white" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {relatedTests.map((t) => (
                    <label key={t.id} className="text-xs border rounded px-2.5 py-1 bg-emerald-50 cursor-pointer">
                      <input type="checkbox" name="labTestId" value={t.id} className="mr-1" />
                      {t.name} - {pkr(t.price)}
                    </label>
                  ))}
                </div>
                {relatedTests.length === 0 && (
                  <p className="text-xs text-slate-500">No tests configured for this speciality yet.</p>
                )}
                {!isMain && otherTests.length > 0 && (
                  <p className="text-xs text-slate-500">Only your speciality&apos;s tests are shown here. Main doctors can order any test.</p>
                )}
              </div>

              {/* Concession Advice */}
              <div className="grid md:grid-cols-2 gap-2 border rounded-lg p-3 bg-amber-50">
                <label className="text-xs font-semibold">Advise concession / welfare discount for Reception (PKR, 0 = none)
                  <input name="concessionAdvice" type="number" defaultValue={v.concessionAdvice || 0} min={0} className="w-full border rounded p-2 text-sm bg-white mt-0.5" />
                </label>
                <label className="text-xs font-semibold">Concession note
                  <input name="concessionNote" defaultValue={v.concessionNote} placeholder="e.g. Widow, orphan, madrassa student, senior citizen, deserving" className="w-full border rounded p-2 text-sm bg-white mt-0.5" />
                </label>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button type="submit" name="submitMode" value="draft" className="border border-amc-navy text-amc-navy bg-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-slate-50 transition">
                  Save Draft Consultation
                </button>
                <button type="submit" name="submitMode" value="submit" className="bg-amc-green text-white px-5 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
                  Submit &amp; Forward (to Lab if tests ordered, else Billing)
                </button>
              </div>
            </form>
          </div>
        );
      })}

      {/* Patients Currently in Laboratory */}
      <div className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-amc-navy">Patients Currently in Laboratory ({awaitingLabVisits.length})</h2>
        {awaitingLabVisits.length === 0 ? (
          <p className="text-sm text-slate-500">No patients waiting on pending laboratory tests right now.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {awaitingLabVisits.map((v) => (
              <div key={v.id} className="border rounded-lg p-3 bg-slate-50 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-amc-navy">{v.patient.name}</span> &middot; Visit #{v.id} &middot;{" "}
                  <span className="text-xs font-semibold text-amber-800">{visitStatusLabel(v.status)}</span>
                  <div className="text-xs text-slate-600 mt-1">
                    {v.labOrders.map((o) => `${o.labTest.name} [${LAB_ORDER_STATUS_LABELS[o.status] || o.status}]`).join(" · ")}
                  </div>
                </div>
                <Link href={`/lab-report/${v.id}`} className="text-xs font-bold text-amc-dark underline self-center">
                  View Lab Status
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All-Clinic Patient Lookup, Longitudinal EMR History & Patient Recall */}
      <div id="patient-lookup" className="bg-white rounded-xl p-4 sm:p-5 shadow border border-slate-200 space-y-4">
        <div>
          <h2 className="font-bold text-lg text-amc-navy">Search Any Clinic Patient &amp; Create Patient Recall</h2>
          <p className="text-xs text-slate-600">
            Authorized doctors can review any registered patient&apos;s longitudinal clinical history (all accesses are audit-logged) and send recall requests to Reception.
          </p>
        </div>

        <form className="flex flex-wrap gap-2">
          <input
            name="patientQ"
            defaultValue={patientQ}
            placeholder="Search all clinic patients by name, father name, phone, CNIC, or address"
            className="flex-1 min-w-[240px] border rounded p-2 text-sm"
          />
          <button className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-sm">Search All Patients</button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {searchedPatients.map((p) => (
            <Link
              key={p.id}
              href={`/doctor?patientId=${p.id}${patientQ ? `&patientQ=${encodeURIComponent(patientQ)}` : ""}#patient-lookup`}
              className={`text-xs px-3 py-1.5 rounded-full border ${
                viewedPatient?.id === p.id
                  ? "bg-amc-green text-white border-amc-green font-bold"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50"
              }`}
            >
              #{p.id} {p.name} ({p.phone})
            </Link>
          ))}
        </div>

        {viewedPatient && (
          <div className="border-t pt-4 space-y-4">
            <div className="bg-slate-50 border rounded-xl p-4 space-y-1 text-sm">
              <div className="font-extrabold text-base text-amc-navy">
                Patient Record: #{viewedPatient.id} {viewedPatient.name} ({viewedPatient.age} yrs, {viewedPatient.gender})
              </div>
              <div className="text-xs text-slate-600">
                Father: {viewedPatient.fatherName || "-"} &middot; Phone: {viewedPatient.phone} &middot; CNIC: {viewedPatient.cnic || "-"} &middot; Address: {viewedPatient.address || "-"}
              </div>
              {viewedPatient.allergies && <div className="text-xs text-red-700 font-semibold">Allergies: {viewedPatient.allergies}</div>}
              {viewedPatient.medicalHistory && <div className="text-xs text-slate-700">Medical History: {viewedPatient.medicalHistory}</div>}
            </div>

            {/* Recall Request Form */}
            <form action="/api/doctor/recall" method="post" className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
              <h3 className="font-bold text-sm text-amc-navy">Request Reception Recall / Follow-up for {viewedPatient.name}</h3>
              <input type="hidden" name="patientId" value={viewedPatient.id} />
              {viewedPatient.visits[0] && <input type="hidden" name="sourceVisitId" value={viewedPatient.visits[0].id} />}
              <div className="grid md:grid-cols-3 gap-2">
                <label className="text-xs font-semibold">Doctor
                  <select name="doctorId" defaultValue={myDoctorId || viewedPatient.visits[0]?.doctorId || doctors[0]?.id || ""} className="w-full border rounded p-2 text-sm bg-white mt-0.5">
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.department})</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold">Preferred Return Date
                  <input name="preferredDate" type="date" min={todayStr()} className="w-full border rounded p-2 text-sm bg-white mt-0.5" />
                </label>
                <label className="text-xs font-semibold">Priority
                  <select name="priority" defaultValue="ROUTINE" className="w-full border rounded p-2 text-sm bg-white mt-0.5">
                    <option value="ROUTINE">Routine</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </label>
              </div>
              <div className="grid md:grid-cols-2 gap-2">
                <input name="reason" required placeholder="Clinical reason for recall *" className="border rounded p-2 text-sm bg-white" />
                <input name="clinicalInstructions" placeholder="Instructions for Reception / Patient" className="border rounded p-2 text-sm bg-white" />
              </div>
              <button className="bg-amc-navy text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-amc-dark transition">
                Send Recall Request to Reception
              </button>
            </form>

            {/* Recall History */}
            {viewedPatient.recalls.length > 0 && (
              <div className="text-xs space-y-1">
                <div className="font-bold text-slate-700">Previous Recall Requests:</div>
                {viewedPatient.recalls.map((r) => (
                  <div key={r.id} className="border rounded p-2 flex flex-wrap justify-between gap-2">
                    <span>
                      <b>{r.reason}</b> ({r.priority}) — {r.doctor.name} {r.preferredDate ? `· Pref: ${r.preferredDate}` : ""}
                    </span>
                    <span className="font-bold">{RECALL_STATUS_LABELS[r.status] || r.status}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Visit History */}
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-amc-navy">Visit &amp; Clinical History ({viewedPatient.visits.length})</h3>
              {viewedPatient.visits.length === 0 ? (
                <p className="text-xs text-slate-500">No recorded visits yet.</p>
              ) : (
                viewedPatient.visits.map((hv) => (
                  <div key={hv.id} className="border rounded-lg p-3 text-xs space-y-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-bold text-amc-navy">
                        Visit #{hv.id} &middot; {hv.createdAt.toLocaleString()} &middot; {hv.doctor.name}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full font-bold ${visitStatusBadgeClass(hv.status)}`}>
                        {visitStatusLabel(hv.status)}
                      </span>
                    </div>
                    <div><b>Diagnosis:</b> {hv.diagnosis || "-"} {hv.symptoms ? `· Symptoms: ${hv.symptoms}` : ""}</div>
                    {hv.treatmentPlan && <div><b>Plan:</b> {hv.treatmentPlan}</div>}
                    {hv.prescriptions.length > 0 && (
                      <div>
                        <b>Rx:</b> {hv.prescriptions.map((pr) => `${pr.medicine.brandName} (${pr.qty} ${pr.unit})`).join(", ")}
                      </div>
                    )}
                    {hv.labOrders.length > 0 && (
                      <div>
                        <b>Labs:</b> {hv.labOrders.map((lo) => `${lo.labTest.name}: ${lo.result || LAB_ORDER_STATUS_LABELS[lo.status] || lo.status}`).join(" · ")}{" "}
                        <Link href={`/lab-report/${hv.id}`} className="text-amc-dark font-bold underline">View Lab Report</Link>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
