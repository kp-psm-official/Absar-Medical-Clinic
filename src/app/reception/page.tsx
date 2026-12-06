import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveStaffRecord } from "@/lib/session";
import { canAccessPortal } from "@/lib/rbac";
import { RECALL_STATUS_LABELS, visitStatusBadgeClass, visitStatusLabel } from "@/lib/workflow";
import { autoMergeExactDuplicates, findDuplicatePatientGroups } from "@/lib/patient-dedup";
import { TIME_SLOTS, todayStr } from "@/lib/utils";
import PatientRegisterForm from "@/components/PatientRegisterForm";
import HmsNav from "@/components/HmsNav";
import DeptNotifications from "@/components/DeptNotifications";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

export default async function Reception({
  searchParams,
}: {
  searchParams: {
    q?: string;
    patient?: string;
    duplicate?: string;
    merged?: string;
    visitStarted?: string;
    rescheduled?: string;
    recallUpdated?: string;
    error?: string;
  };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!canAccessPortal(staff, "reception")) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Reception Portal"
        allowedRolesText="Super Administrator, Receptionist, or Reception-enabled Staff"
      />
    );
  }

  const q = (searchParams.q || "").trim();
  const selectedId = searchParams.patient ? parseInt(searchParams.patient, 10) || null : null;

  // Automatically merge exact identity duplicates (normalized CNIC, or normalized Phone + Name)
  // before loading queues so legacy duplicates (#8 & #9) collapse safely with all history intact.
  const autoMergedCount = await autoMergeExactDuplicates(prisma, staff);
  const { samePhoneGroups } = await findDuplicatePatientGroups(prisma);

  const [patients, selectedPatient, doctors, feeSetting, activeVisits, labVisits, appointments, recalls] =
    await Promise.all([
      prisma.patient.findMany({
        where: q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { fatherName: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
                { cnic: { contains: q } },
                { address: { contains: q, mode: "insensitive" } },
              ],
            }
          : undefined,
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      selectedId ? prisma.patient.findUnique({ where: { id: selectedId } }) : Promise.resolve(null),
      prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
      prisma.clinicSetting.findUnique({ where: { key: "registrationFee" } }),
      prisma.visit.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          status: true,
          visitReason: true,
          createdAt: true,
          patientId: true,
          patient: { select: { id: true, name: true, phone: true } },
          doctor: { select: { id: true, name: true, department: true } },
          bill: { select: { id: true, status: true, paid: true, total: true } },
          labOrders: { select: { id: true, status: true } },
        },
      }),
      prisma.visit.findMany({
        where: { labOrders: { some: { status: { in: ["RELEASED", "COMPLETED"] } } } },
        orderBy: { createdAt: "desc" },
        take: 12,
        select: {
          id: true,
          createdAt: true,
          patient: { select: { name: true, phone: true } },
          doctor: { select: { name: true } },
          labOrders: { where: { status: { in: ["RELEASED", "COMPLETED"] } }, select: { id: true } },
        },
      }),
      prisma.appointment.findMany({
        where: { status: { in: ["SCHEDULED", "ARRIVED"] } },
        orderBy: [{ date: "asc" }, { time: "asc" }],
        take: 30,
        include: { doctor: true },
      }),
      prisma.patientRecall.findMany({
        where: { status: { notIn: ["COMPLETED", "CANCELLED"] } },
        orderBy: [{ createdAt: "desc" }],
        take: 25,
        include: { patient: true, doctor: true },
      }),
    ]);

  const defaultRegFee = parseInt(feeSetting?.value || "200", 10) || 200;
  const editTarget = selectedPatient || (q && patients.length === 1 ? patients[0] : null);

  return (
    <div className="space-y-5">
      <HmsNav staff={staff} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-amc-navy">Reception &amp; Front Desk</h1>
          <p className="text-sm text-slate-600">
            Patient registration, visit check-in, appointment desk, doctor recalls, and billing handoff.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/billing" className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
            Open Billing Counter
          </Link>
        </div>
      </div>

      <DeptNotifications dept="RECEPTION" backPath="/reception" />

      {searchParams.visitStarted && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Visit #{searchParams.visitStarted} created and forwarded to Doctor queue.
        </div>
      )}
      {searchParams.rescheduled && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Appointment rescheduled successfully.
        </div>
      )}
      {searchParams.recallUpdated && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Patient recall status updated.
        </div>
      )}
      {searchParams.error === "slot-taken" && (
        <div className="bg-red-100 border border-red-300 text-red-900 p-3 rounded-lg font-bold text-sm">
          That doctor already has a scheduled booking at the requested date and time.
        </div>
      )}
      {searchParams.error === "invalid-reschedule" && (
        <div className="bg-red-100 border border-red-300 text-red-900 p-3 rounded-lg font-bold text-sm">
          Please select today or a future date and valid time slot.
        </div>
      )}
      {(autoMergedCount > 0 || searchParams.merged) && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Merged {autoMergedCount > 0 ? autoMergedCount : searchParams.merged} duplicate patient record(s) into primary patient ID(s) with all visits, bills, and lab records preserved.
        </div>
      )}
      {searchParams.duplicate && (
        <div className="bg-amber-100 border border-amber-300 text-amber-900 p-3 rounded-lg font-bold text-sm">
          Duplicate registration prevented: patient #{selectedId || "existing"} already exists (matched by normalized CNIC or Phone + Name) and has been selected below.
        </div>
      )}

      {/* 1. Register & 2. Check-in / Start Visit */}
      <div className="grid md:grid-cols-2 gap-4">
        <PatientRegisterForm action="/api/reception/register-patient" />

        <div className="bg-white rounded-xl p-4 shadow space-y-3">
          <h2 className="font-bold text-amc-navy">2. Search patient / start visit check-in</h2>
          <form className="flex gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search name, father name, phone, CNIC or address"
              className="flex-1 border rounded p-2 text-sm"
            />
            <button className="bg-amc-navy text-white px-4 rounded font-bold text-sm">Search</button>
          </form>

          <form action="/api/reception/start-visit" method="post" className="space-y-2 border-t pt-3">
            <label className="text-xs font-semibold text-slate-600 block">
              Patient *
              <select name="patientId" required defaultValue={selectedId || ""} className="w-full border rounded p-2 text-sm mt-0.5">
                <option value="">Select patient</option>
                {selectedPatient && !patients.some((p) => p.id === selectedPatient.id) && (
                  <option value={selectedPatient.id}>
                    #{selectedPatient.id} {selectedPatient.name} - {selectedPatient.phone}
                  </option>
                )}
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} {p.name} - {p.phone} {p.cnic ? `(${p.cnic})` : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-600 block">
              Assign Doctor *
              <select name="doctorId" required className="w-full border rounded p-2 text-sm mt-0.5">
                <option value="">Select doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} - {d.department}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-600 block">
                Registration Fee (PKR)
                <input name="registrationFee" type="number" defaultValue={defaultRegFee} min={0} className="w-full border rounded p-2 text-sm mt-0.5" />
              </label>
              <label className="text-xs font-semibold text-slate-600 block">
                Linked Appointment ID (optional)
                <input name="appointmentId" type="number" placeholder="e.g. 14" className="w-full border rounded p-2 text-sm mt-0.5" />
              </label>
            </div>

            <label className="text-xs font-semibold text-slate-600 block">
              Reason for Visit / Check-in Note
              <input name="visitReason" placeholder="e.g. Fever & cough, follow-up, BP check" className="w-full border rounded p-2 text-sm mt-0.5" />
            </label>

            <p className="text-xs text-slate-500">
              Doctor consultation fee is applied automatically according to clinic fee configuration.
            </p>
            <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold w-full hover:bg-amc-navy transition">
              Check-In Patient &amp; Send to Doctor Queue
            </button>
          </form>

          {patients.length > 0 && (
            <div className="border-t pt-2">
              <div className="text-xs font-bold text-slate-500 mb-1">Matching Registered Patients (click to edit demographics)</div>
              <div className="flex flex-wrap gap-1.5">
                {patients.slice(0, 8).map((p) => (
                  <Link
                    key={p.id}
                    href={`/reception?patient=${p.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className={`text-xs px-2.5 py-1 rounded-full border ${
                      editTarget?.id === p.id
                        ? "bg-amc-navy text-white border-amc-navy"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50"
                    }`}
                  >
                    #{p.id} {p.name} ({p.phone})
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Demographic Edit Panel (Reception Permitted Fields Only) */}
      {editTarget && (
        <form action="/api/reception/update-patient" method="post" className="bg-white rounded-xl p-4 shadow border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-amc-navy">
              Update Patient Demographics — #{editTarget.id} {editTarget.name}
            </h2>
            <span className="text-xs text-slate-500">Clinical notes &amp; allergies are restricted to doctors.</span>
          </div>
          <input type="hidden" name="patientId" value={editTarget.id} />
          <div className="grid sm:grid-cols-4 gap-2">
            <label className="text-xs">Full Name
              <input name="name" required defaultValue={editTarget.name} className="w-full border rounded p-2 text-sm" />
            </label>
            <label className="text-xs">Father / Guardian
              <input name="fatherName" defaultValue={editTarget.fatherName} className="w-full border rounded p-2 text-sm" />
            </label>
            <label className="text-xs">Phone
              <input name="phone" required defaultValue={editTarget.phone} className="w-full border rounded p-2 text-sm" />
            </label>
            <label className="text-xs">Emergency Contact
              <input name="emergencyContact" defaultValue={editTarget.emergencyContact} className="w-full border rounded p-2 text-sm" />
            </label>
            <label className="text-xs">Age
              <input name="age" type="number" defaultValue={editTarget.age} className="w-full border rounded p-2 text-sm" />
            </label>
            <label className="text-xs">Gender
              <select name="gender" defaultValue={editTarget.gender} className="w-full border rounded p-2 text-sm">
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </label>
            <label className="text-xs">Date of Birth
              <input name="dob" type="date" defaultValue={editTarget.dob} className="w-full border rounded p-2 text-sm" />
            </label>
            <label className="text-xs">Address
              <input name="address" defaultValue={editTarget.address} className="w-full border rounded p-2 text-sm" />
            </label>
          </div>
          <button className="bg-amc-navy text-white px-4 py-1.5 rounded-lg font-bold text-sm">
            Save Demographic Changes
          </button>
        </form>
      )}

      {/* Shared-Phone / Possible Spelling-Variant Duplicate Review */}
      {samePhoneGroups.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-amc-navy">
                Shared-Phone &amp; Possible Duplicate Patient Review ({samePhoneGroups.length})
              </h2>
              <p className="text-xs text-slate-600">
                Exact name+phone and CNIC duplicates auto-merge automatically. Groups below share a phone number with slightly different names — review before merging in case they are family members or spelling typos.
              </p>
            </div>
            <form action="/api/reception/merge-patients" method="post">
              <input type="hidden" name="mode" value="auto" />
              <button className="bg-amc-navy text-white px-3 py-1.5 rounded-lg text-xs font-bold">
                Re-run Auto-Merge
              </button>
            </form>
          </div>
          <div className="space-y-2">
            {samePhoneGroups.map((g) => (
              <div key={g.key} className="bg-white border rounded-lg p-3 text-xs space-y-2">
                <div className="font-bold text-amc-navy">
                  Primary Candidate: #{g.primary.id} {g.primary.name} ({g.primary.phone})
                  {g.primary.fatherName ? ` · s/o ${g.primary.fatherName}` : ""}
                </div>
                <form action="/api/reception/merge-patients" method="post" className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="mode" value="manual" />
                  <input type="hidden" name="primaryId" value={g.primary.id} />
                  {g.others.map((o) => (
                    <label key={o.id} className="inline-flex items-center gap-1 border rounded px-2 py-1 bg-slate-50">
                      <input type="checkbox" name="duplicateId" value={o.id} />
                      <span>
                        #{o.id} <b>{o.name}</b> ({o.phone})
                      </span>
                    </label>
                  ))}
                  <button className="bg-amber-600 text-white px-3 py-1 rounded font-bold hover:bg-amber-700 transition">
                    Merge Selected into #{g.primary.id}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Doctor Patient Recall Requests */}
      <div className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-amc-navy">Doctor Recall &amp; Follow-up Requests ({recalls.length})</h2>
        {recalls.length === 0 ? (
          <p className="text-sm text-slate-500">No pending doctor recall requests.</p>
        ) : (
          <div className="space-y-3">
            {recalls.map((r) => (
              <div key={r.id} className="border rounded-lg p-3 bg-slate-50 space-y-2">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <div>
                    <span className="font-bold text-amc-navy">Recall #{r.id} — {r.patient.name}</span> ({r.patient.phone})
                    <div className="text-xs text-slate-600">
                      Requested by <b>{r.doctor.name}</b> &middot; Priority:{" "}
                      <span className={r.priority === "URGENT" ? "font-bold text-red-700" : "font-semibold"}>
                        {r.priority}
                      </span>{" "}
                      &middot; Preferred date: {r.preferredDate || "ASAP"}
                    </div>
                    <div className="text-xs text-slate-700 mt-1">
                      Reason: <b>{r.reason}</b>
                      {r.clinicalInstructions ? ` · Note: ${r.clinicalInstructions}` : ""}
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 self-start">
                    {RECALL_STATUS_LABELS[r.status] || r.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 items-end justify-between pt-2 border-t">
                  <form action="/api/reception/update-recall" method="post" className="flex flex-wrap gap-2 items-end">
                    <input type="hidden" name="recallId" value={r.id} />
                    <label className="text-xs">Status
                      <select name="status" defaultValue={r.status} className="block border rounded p-1.5 text-xs bg-white">
                        <option value="RECEPTION_NOTIFIED">Reception Notified</option>
                        <option value="PATIENT_CONTACTED">Patient Contacted</option>
                        <option value="APPOINTMENT_SCHEDULED">Appointment Scheduled</option>
                        <option value="PATIENT_ARRIVED">Patient Arrived</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </label>
                    <label className="text-xs">Schedule Follow-up Date
                      <input name="scheduleDate" type="date" min={todayStr()} defaultValue={r.preferredDate || ""} className="block border rounded p-1.5 text-xs bg-white" />
                    </label>
                    <label className="text-xs">Time
                      <select name="scheduleTime" defaultValue="" className="block border rounded p-1.5 text-xs bg-white">
                        <option value="">No new slot</option>
                        {TIME_SLOTS.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs">Reception Note
                      <input name="receptionNote" defaultValue={r.receptionNote} placeholder="Call outcome / note" className="block border rounded p-1.5 text-xs bg-white w-44" />
                    </label>
                    <button className="bg-amc-navy text-white px-3 py-1.5 rounded text-xs font-bold">
                      Update Recall
                    </button>
                  </form>

                  <form action="/api/reception/start-visit" method="post">
                    <input type="hidden" name="patientId" value={r.patientId} />
                    <input type="hidden" name="doctorId" value={r.doctorId} />
                    <input type="hidden" name="recallId" value={r.id} />
                    <input type="hidden" name="registrationFee" value={defaultRegFee} />
                    <input type="hidden" name="visitReason" value={`Recall follow-up: ${r.reason}`} />
                    <button className="bg-amc-green text-white px-3 py-1.5 rounded text-xs font-bold">
                      Check-In Now (Recall Visit)
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Patient Queue Tracking (Non-clinical status view) */}
      <div className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-amc-navy">Active &amp; Recent Patient Queue ({activeVisits.length})</h2>
        {activeVisits.length === 0 ? (
          <p className="text-sm text-slate-500">No visits recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Visit</th>
                  <th className="py-2 pr-3">Patient</th>
                  <th className="py-2 pr-3">Doctor</th>
                  <th className="py-2 pr-3">Workflow Stage</th>
                  <th className="py-2 pr-3">Billing</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {activeVisits.map((v) => {
                  const releasedLabs = v.labOrders.some((o) => o.status === "RELEASED" || o.status === "COMPLETED");
                  return (
                    <tr key={v.id}>
                      <td className="py-2 pr-3 font-semibold text-slate-600">#{v.id}</td>
                      <td className="py-2 pr-3">
                        <div className="font-bold text-amc-navy">{v.patient.name}</div>
                        <div className="text-xs text-slate-500">{v.patient.phone}{v.visitReason ? ` · ${v.visitReason}` : ""}</div>
                      </td>
                      <td className="py-2 pr-3 text-xs">{v.doctor.name} ({v.doctor.department})</td>
                      <td className="py-2 pr-3">
                        <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${visitStatusBadgeClass(v.status)}`}>
                          {visitStatusLabel(v.status)}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-xs">
                        {v.bill ? (
                          <Link href={`/billing/${v.bill.id}`} className="font-bold text-amc-dark underline">
                            Bill #{v.bill.id} ({v.bill.status})
                          </Link>
                        ) : (
                          <Link href="/billing" className="text-slate-500 hover:underline">Not billed</Link>
                        )}
                      </td>
                      <td className="py-2 text-xs">
                        {releasedLabs && (
                          <Link href={`/lab-report/${v.id}`} className="text-amc-dark font-bold underline">
                            Lab Report
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Scheduled / Arrived Appointments */}
      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2 text-amc-navy">Scheduled &amp; Arrived Appointments ({appointments.length})</h2>
        {appointments.length === 0 ? (
          <p className="text-sm text-slate-500">No upcoming scheduled appointments.</p>
        ) : (
          <ul className="text-sm divide-y">
            {appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-2 items-center justify-between py-2.5">
                <div>
                  <span className="font-bold text-amc-navy">#{a.id} {a.patientName}</span> &middot; {a.phone}{" "}
                  <span className={`ml-1 text-xs font-bold px-2 py-0.5 rounded-full ${a.status === "ARRIVED" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
                    {a.status}
                  </span>
                  <div className="text-xs text-slate-500">
                    {a.doctor.name} ({a.doctor.department}) &middot; {a.date} {a.time}
                    {a.reason ? ` · ${a.reason}` : ""}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  {a.status === "SCHEDULED" && (
                    <form action="/api/reception/mark-arrived" method="post">
                      <input type="hidden" name="id" value={a.id} />
                      <button className="bg-amc-green text-white px-2.5 py-1 rounded text-xs font-bold">
                        Mark Arrived
                      </button>
                    </form>
                  )}
                  <form action="/api/appointments/reschedule" method="post" className="flex flex-wrap gap-1.5 items-center">
                    <input type="hidden" name="id" value={a.id} />
                    <input type="date" name="date" defaultValue={a.date} min={todayStr()} className="border rounded px-2 py-1 text-xs" />
                    <select name="time" defaultValue={a.time} className="border rounded px-2 py-1 text-xs">
                      {TIME_SLOTS.map((t) => (<option key={t} value={t}>{t}</option>))}
                    </select>
                    <button className="bg-slate-100 border border-slate-300 text-amc-navy px-2.5 py-1 rounded text-xs font-bold">Reschedule</button>
                  </form>
                  <form action="/api/appointments/cancel" method="post" className="flex items-center gap-1">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="cancelReason" placeholder="Cancel reason" className="border rounded px-2 py-1 text-xs w-28" />
                    <button className="text-red-600 text-xs font-bold px-2 py-1">Cancel</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-slate-500 mt-2">
          After marking an appointment as Arrived, select or register the patient above and enter the Appointment ID to link it cleanly to the check-in visit.
        </p>
      </div>

      {/* Ready Lab Reports */}
      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2 text-amc-navy">Verified Lab Reports — A4 Print</h2>
        {labVisits.length === 0 ? (
          <p className="text-sm text-slate-500">No verified lab reports ready yet.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {labVisits.map((v) => (
              <li key={v.id} className="flex flex-wrap gap-2 justify-between border-b py-1.5">
                <span>
                  <b>{v.patient.name}</b> ({v.patient.phone}) &mdash; {v.doctor.name} &middot; {v.labOrders.length} verified test{v.labOrders.length === 1 ? "" : "s"}
                </span>
                <Link href={`/lab-report/${v.id}`} className="text-amc-dark font-bold underline">
                  Print full lab report
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
