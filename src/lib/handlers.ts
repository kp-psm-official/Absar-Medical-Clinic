// Enterprise HMS workflow handlers for Absar Medical Clinic (AMC).
// All handlers run through src/lib/api-route.ts with server-side RBAC checks,
// Prisma transactions on financial/inventory mutations, AuditLog tracking,
// and inter-department WorkflowNotification alerts.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { DEPARTMENTS, getDepartmentStatus, getDepartmentStatuses, isBookable } from "./departments";
import { hashPassword, usernameFromName } from "./auth";
import { getStaffSession } from "./session";
import { hasPermission, type StaffAuthRecord } from "./rbac";
import { isVisitClosed } from "./workflow";
import { writeAuditLog } from "./audit";
import { notifyDepartment } from "./notifications";
import { todayStr } from "./utils";
import {
  autoMergeExactDuplicates,
  findMatchingPatient,
  mergePatientsTransactional,
  normalizePhone,
} from "./patient-dedup";
import { paramsForTest } from "../../prisma/labPanels";
import { deleteFromB2, isB2Configured, uploadToB2 } from "./b2";

export type HandlerResult = { redirect: string };

function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
}
function str(v: FormDataEntryValue | null): string {
  return String(v ?? "").trim();
}
function badRequest(msg: string): never {
  const e = new Error(msg) as Error & { status?: number };
  e.status = 400;
  throw e;
}

function calcBillTotal(
  visit: { registrationFee: number; consultationFee: number },
  prescriptions: { price: number; qty: number; finalized?: boolean; unavailable?: boolean }[],
  labOrders: { price: number; status?: string }[],
  discount: number
) {
  const labTotal = labOrders
    .filter((o) => o.status !== "CANCELLED" && o.status !== "REJECTED")
    .reduce((s, o) => s + o.price, 0);
  const medTotal = prescriptions
    .filter((p) => p.finalized !== false && !p.unavailable)
    .reduce((s, p) => s + p.price * p.qty, 0);
  return Math.max(0, visit.registrationFee + visit.consultationFee + labTotal + medTotal - discount);
}

async function recalcBill(visitId: number) {
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { prescriptions: true, labOrders: true, bill: true },
  });
  if (!visit || !visit.bill) return;
  const total = calcBillTotal(visit, visit.prescriptions, visit.labOrders, visit.bill.discount);
  const paidAmount = visit.bill.paidAmount;
  const status =
    visit.bill.status === "REFUNDED"
      ? "REFUNDED"
      : paidAmount >= total
        ? "PAID"
        : paidAmount > 0
          ? "PARTIALLY_PAID"
          : "UNPAID";
  await prisma.bill.update({
    where: { id: visit.bill.id },
    data: { total, paid: paidAmount >= total, status },
  });
}

// ---------- Reception ----------
export async function registerPatient(formData: FormData, staff?: StaffAuthRecord | null) {
  const name = str(formData.get("name"));
  const fatherName = str(formData.get("fatherName"));
  const cnic = str(formData.get("cnic"));
  const rawPhone = str(formData.get("phone"));
  const phone = normalizePhone(rawPhone) || rawPhone;

  const existing = await findMatchingPatient(prisma, { name, fatherName, cnic, phone });
  if (existing) {
    // Enrich only missing fields on the existing patient instead of creating a duplicate
    const address = str(formData.get("address"));
    const age = num(formData.get("age"));
    const dob = str(formData.get("dob"));
    const emergencyContact = str(formData.get("emergencyContact"));
    const allergies = str(formData.get("allergies"));
    const medicalHistory = str(formData.get("medicalHistory"));

    await prisma.patient.update({
      where: { id: existing.id },
      data: {
        ...(!existing.fatherName && fatherName ? { fatherName } : {}),
        ...(!existing.cnic && cnic ? { cnic } : {}),
        ...(!existing.address && address ? { address } : {}),
        ...((!existing.age || existing.age <= 0) && age > 0 ? { age } : {}),
        ...(!existing.dob && dob ? { dob } : {}),
        ...(!existing.emergencyContact && emergencyContact ? { emergencyContact } : {}),
        ...(!existing.allergies && allergies ? { allergies } : {}),
        ...(!existing.medicalHistory && medicalHistory ? { medicalHistory } : {}),
      },
    });

    await writeAuditLog({
      user: staff,
      action: "PATIENT_DUPLICATE_PREVENTED",
      entityType: "Patient",
      entityId: existing.id,
      patientId: existing.id,
      newValue: { attemptedName: name, phone, cnic },
    });

    revalidatePath("/reception");
    return { redirect: `/reception?duplicate=1&patient=${existing.id}` };
  }

  const patient = await prisma.patient.create({
    data: {
      name,
      fatherName,
      cnic,
      phone,
      address: str(formData.get("address")),
      age: num(formData.get("age")),
      gender: str(formData.get("gender")) || "Male",
      dob: str(formData.get("dob")),
      emergencyContact: str(formData.get("emergencyContact")),
      allergies: str(formData.get("allergies")),
      medicalHistory: str(formData.get("medicalHistory")),
    },
  });
  await writeAuditLog({
    user: staff,
    action: "PATIENT_REGISTER",
    entityType: "Patient",
    entityId: patient.id,
    patientId: patient.id,
    newValue: { name: patient.name, phone: patient.phone },
  });
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: `/reception?patient=${patient.id}` };
}

export async function updatePatientDemographics(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const patientId = num(formData.get("patientId"));
  const old = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!old) badRequest("Patient not found.");
  const nextName = str(formData.get("name")) || old.name;
  const nextFatherName = str(formData.get("fatherName"));
  const rawPhone = str(formData.get("phone")) || old.phone;
  const nextPhone = normalizePhone(rawPhone) || rawPhone;

  const collision = await findMatchingPatient(
    prisma,
    { name: nextName, fatherName: nextFatherName, cnic: old.cnic, phone: nextPhone },
    patientId
  );
  if (collision) {
    return { redirect: `/reception?duplicate=1&patient=${collision.id}` };
  }

  const updated = await prisma.patient.update({
    where: { id: patientId },
    data: {
      name: nextName,
      fatherName: nextFatherName,
      phone: nextPhone,
      address: str(formData.get("address")),
      age: num(formData.get("age"), old.age),
      gender: str(formData.get("gender")) || old.gender,
      dob: str(formData.get("dob")),
      emergencyContact: str(formData.get("emergencyContact")),
    },
  });
  await writeAuditLog({
    user: staff,
    action: "PATIENT_DEMOGRAPHICS_UPDATE",
    entityType: "Patient",
    entityId: patientId,
    patientId,
    previousValue: { name: old.name, phone: old.phone, address: old.address },
    newValue: { name: updated.name, phone: updated.phone, address: updated.address },
  });
  revalidatePath("/reception");
  return { redirect: `/reception?patient=${patientId}` };
}

export async function mergePatientsHandler(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const mode = str(formData.get("mode")) || "manual";
  if (mode === "auto") {
    const mergedCount = await autoMergeExactDuplicates(prisma, staff);
    revalidatePath("/reception");
    revalidatePath("/dashboard");
    revalidatePath("/doctor");
    revalidatePath("/billing");
    return { redirect: `/reception?merged=${mergedCount}` };
  }

  const primaryId = num(formData.get("primaryId"));
  const rawDupIds = formData
    .getAll("duplicateId")
    .map((v) => parseInt(String(v), 10))
    .filter((id) => Number.isFinite(id) && id > 0 && id !== primaryId);

  if (!primaryId || rawDupIds.length === 0) {
    return { redirect: "/reception" };
  }

  const res = await mergePatientsTransactional(prisma, primaryId, rawDupIds, staff, "PATIENTS_MERGED");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  revalidatePath("/doctor");
  revalidatePath("/billing");
  return { redirect: `/reception?merged=${res ? res.mergedIds.length : 0}&patient=${primaryId}` };
}

export async function startVisit(formData: FormData, staff?: StaffAuthRecord | null) {
  const patientId = num(formData.get("patientId"));
  const doctorId = num(formData.get("doctorId"));
  const visitReason = str(formData.get("visitReason"));
  const recallIdRaw = formData.get("recallId");
  const recallId = recallIdRaw ? num(recallIdRaw) : null;

  const [patient, doctor] = await Promise.all([
    prisma.patient.findUnique({ where: { id: patientId } }),
    prisma.doctor.findUnique({ where: { id: doctorId } }),
  ]);
  if (!patient) badRequest("Patient not found.");
  if (!doctor || !doctor.active) badRequest("Active doctor not found.");

  const appointmentIdRaw = formData.get("appointmentId");
  const appointmentId = appointmentIdRaw ? num(appointmentIdRaw) : null;

  const visit = await prisma.visit.create({
    data: {
      patientId,
      doctorId,
      registrationFee: num(formData.get("registrationFee"), 200),
      consultationFee: doctor.fee,
      visitReason,
      status: "WAITING_FOR_DOCTOR",
      checkedInBy: staff?.id ?? null,
      appointmentId: appointmentId || undefined,
    },
  });

  if (appointmentId) {
    await prisma.appointment.update({ where: { id: appointmentId }, data: { status: "CHECKED_IN" } });
  }
  if (recallId) {
    await prisma.patientRecall.update({ where: { id: recallId }, data: { status: "PATIENT_ARRIVED" } });
  }

  await Promise.all([
    notifyDepartment({
      fromDept: "RECEPTION",
      toDept: "DOCTOR",
      title: `New patient waiting: ${patient.name}`,
      message: `Visit #${visit.id} assigned to ${doctor.name}${visitReason ? ` — ${visitReason}` : ""}.`,
      visitId: visit.id,
      patientId,
    }),
    writeAuditLog({
      user: staff,
      action: "VISIT_CREATE",
      entityType: "Visit",
      entityId: visit.id,
      patientId,
      visitId: visit.id,
      newValue: { doctorId, status: visit.status, visitReason },
    }),
  ]);

  revalidatePath("/reception");
  revalidatePath("/doctor");
  revalidatePath("/dashboard");
  return { redirect: `/reception?visitStarted=${visit.id}` };
}

export async function markAppointmentArrived(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const id = num(formData.get("id"));
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) return { redirect: "/reception" };
  await prisma.appointment.update({ where: { id }, data: { status: "ARRIVED" } });
  await writeAuditLog({
    user: staff,
    action: "APPOINTMENT_ARRIVED",
    entityType: "Appointment",
    entityId: id,
    newValue: { status: "ARRIVED" },
  });
  revalidatePath("/reception");
  return { redirect: "/reception" };
}

export async function updateRecallStatus(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const recallId = num(formData.get("recallId"));
  const nextStatus = str(formData.get("status"));
  const receptionNote = str(formData.get("receptionNote"));
  const scheduleDate = str(formData.get("scheduleDate"));
  const scheduleTime = str(formData.get("scheduleTime"));

  const recall = await prisma.patientRecall.findUnique({
    where: { id: recallId },
    include: { patient: true, doctor: true },
  });
  if (!recall) badRequest("Recall request not found.");

  let appointmentId = recall.appointmentId;
  let finalStatus = nextStatus || recall.status;

  // If Reception chooses a date & time, schedule the linked follow-up appointment cleanly without duplicating patient.
  if (scheduleDate && scheduleTime) {
    if (scheduleDate < todayStr()) return { redirect: "/reception?error=invalid-reschedule" };
    const conflict = await prisma.appointment.findFirst({
      where: { doctorId: recall.doctorId, date: scheduleDate, time: scheduleTime, status: "SCHEDULED" },
    });
    if (conflict) return { redirect: "/reception?error=slot-taken" };
    const appt = await prisma.appointment.create({
      data: {
        patientName: recall.patient.name,
        phone: recall.patient.phone,
        doctorId: recall.doctorId,
        date: scheduleDate,
        time: scheduleTime,
        reason: `Recall #${recall.id}: ${recall.reason}`,
        status: "SCHEDULED",
      },
    });
    appointmentId = appt.id;
    finalStatus = "APPOINTMENT_SCHEDULED";
  }

  await prisma.patientRecall.update({
    where: { id: recallId },
    data: {
      status: finalStatus,
      receptionNote: receptionNote || recall.receptionNote,
      appointmentId,
    },
  });

  await writeAuditLog({
    user: staff,
    action: "RECALL_STATUS_UPDATE",
    entityType: "PatientRecall",
    entityId: recallId,
    patientId: recall.patientId,
    previousValue: { status: recall.status },
    newValue: { status: finalStatus, appointmentId },
    reason: receptionNote,
  });

  revalidatePath("/reception");
  revalidatePath("/doctor");
  revalidatePath("/appointments");
  return { redirect: "/reception?recallUpdated=1" };
}

// ---------- Appointments ----------
export async function bookAppointment(formData: FormData) {
  const patientName = str(formData.get("patientName"));
  const phone = str(formData.get("phone"));
  const doctorId = num(formData.get("doctorId"));
  const date = str(formData.get("date"));
  const time = str(formData.get("time"));
  const reason = str(formData.get("reason"));

  if (!patientName || !phone || !doctorId || !date || !time) {
    return { redirect: "/appointments?error=missing-fields" };
  }
  if (date < todayStr()) {
    return { redirect: "/appointments?error=past-date" };
  }

  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor || !doctor.active) return { redirect: "/appointments?error=unavailable" };
  const settings = await prisma.clinicSetting.findMany();
  if (!isBookable(getDepartmentStatus(doctor.department, getDepartmentStatuses(settings)))) {
    return { redirect: "/appointments?error=unavailable" };
  }
  const existing = await prisma.appointment.findFirst({ where: { doctorId, date, time, status: "SCHEDULED" } });
  if (existing) return { redirect: "/appointments?error=slot-taken" };

  const created = await prisma.appointment.create({
    data: { patientName, phone, doctorId, date, time, reason, status: "SCHEDULED" },
  });
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: `/appointments?booked=1&ref=${created.id}` };
}

export async function cancelAppointment(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const id = num(formData.get("id"));
  if (!id) return { redirect: "/appointments?error=cancel-mismatch" };

  const session = staff || getStaffSession();
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt || appt.status === "CANCELLED") return { redirect: "/appointments?error=cancel-mismatch" };

  if (!session) {
    const phoneDigits = str(formData.get("phone")).replace(/[^0-9]/g, "");
    const storedDigits = appt.phone.replace(/[^0-9]/g, "");
    if (!phoneDigits || phoneDigits !== storedDigits) {
      return { redirect: "/appointments?error=cancel-mismatch" };
    }
  }

  const cancelReason = str(formData.get("cancelReason"));
  await prisma.appointment.update({ where: { id }, data: { status: "CANCELLED", cancelReason } });
  if (staff) {
    await writeAuditLog({
      user: staff,
      action: "APPOINTMENT_CANCEL",
      entityType: "Appointment",
      entityId: id,
      reason: cancelReason,
    });
  }
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: session ? "/reception" : "/appointments?cancelled=1" };
}

export async function rescheduleAppointment(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const id = num(formData.get("id"));
  const date = str(formData.get("date"));
  const time = str(formData.get("time"));
  if (!id || !date || !time || date < todayStr()) {
    return { redirect: "/reception?error=invalid-reschedule" };
  }
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) return { redirect: "/reception" };

  const conflict = await prisma.appointment.findFirst({
    where: { doctorId: appt.doctorId, date, time, status: "SCHEDULED", id: { not: id } },
  });
  if (conflict) return { redirect: "/reception?error=slot-taken" };

  await prisma.appointment.update({ where: { id }, data: { date, time, status: "SCHEDULED" } });
  await writeAuditLog({
    user: staff,
    action: "APPOINTMENT_RESCHEDULE",
    entityType: "Appointment",
    entityId: id,
    previousValue: { date: appt.date, time: appt.time },
    newValue: { date, time },
  });
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: "/reception?rescheduled=1" };
}

// ---------- Doctor ----------
export async function saveConsultation(formData: FormData, staff?: StaffAuthRecord | null) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { labOrders: true, patient: true, doctor: true },
  });
  if (!visit) badRequest("Visit not found.");
  if (isVisitClosed(visit.status)) {
    badRequest("Completed or cancelled visits cannot be edited directly.");
  }

  const submitMode = str(formData.get("submitMode")) || "submit"; // "draft" or "submit"
  const isDraft = submitMode === "draft";

  // Update patient allergies/history if provided by doctor
  const allergies = str(formData.get("patientAllergies"));
  const patientHistory = str(formData.get("patientMedicalHistory"));
  if (allergies || patientHistory) {
    await prisma.patient.update({
      where: { id: visit.patientId },
      data: {
        ...(allergies ? { allergies } : {}),
        ...(patientHistory ? { medicalHistory: patientHistory } : {}),
      },
    });
  }

  // Add up to 5 prescribed medicines
  for (let i = 1; i <= 5; i++) {
    const medId = parseInt(String(formData.get(`medicineId${i}`) ?? ""), 10);
    if (!medId) continue;
    const qty = parseInt(String(formData.get(`qty${i}`) ?? "1"), 10) || 1;
    const unit = str(formData.get(`unit${i}`)) === "BOX" ? "BOX" : "TABLET";
    const med = await prisma.medicine.findUnique({ where: { id: medId } });
    if (!med) continue;
    const unitPrice =
      unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
    await prisma.prescriptionItem.create({
      data: {
        visitId,
        medicineId: med.id,
        qty,
        unit,
        price: unitPrice,
        dosage: str(formData.get(`dosage${i}`)) || str(formData.get("dosage")) || "1 tablet",
        frequency: str(formData.get(`frequency${i}`)) || "3 times a day",
        duration: str(formData.get(`duration${i}`)) || "",
        route: str(formData.get(`route${i}`)) || "Oral",
        instructions: str(formData.get(`instructions${i}`)) || "",
        notes: str(formData.get(`notes${i}`)) || "",
        finalized: !isDraft,
      },
    });
  }

  // If submitting, finalize any existing draft prescriptions on this visit
  if (!isDraft) {
    await prisma.prescriptionItem.updateMany({
      where: { visitId, finalized: false },
      data: { finalized: true },
    });
  }

  // Order any selected lab tests
  const labIds = formData.getAll("labTestId").map((v) => parseInt(String(v), 10)).filter(Boolean);
  const labPriority = str(formData.get("labPriority")) === "URGENT" ? "URGENT" : "ROUTINE";
  const labClinicalNotes = str(formData.get("labClinicalNotes"));
  let orderedNewLab = false;

  for (const labTestId of labIds) {
    const test = await prisma.labTest.findUnique({ where: { id: labTestId } });
    if (!test) continue;
    const order = await prisma.labOrder.create({
      data: {
        visitId,
        labTestId: test.id,
        price: test.price,
        status: "ORDERED",
        priority: labPriority,
        clinicalNotes: labClinicalNotes,
      },
    });
    orderedNewLab = true;
    const params = paramsForTest(test.name);
    if (params.length > 0) {
      await prisma.labOrderResult.createMany({
        data: params.map((prm) => ({
          labOrderId: order.id,
          parameter: prm.name,
          unit: prm.unit,
          normalRange: prm.range,
          result: "",
        })),
      });
    }
  }

  // Mark any released lab results on this visit as reviewed by Doctor
  await prisma.labOrder.updateMany({
    where: {
      visitId,
      status: { in: ["RELEASED", "COMPLETED", "VERIFIED"] },
      reviewedByDoctorAt: null,
    },
    data: { reviewedByDoctorAt: new Date() },
  });

  const openLabCount = await prisma.labOrder.count({
    where: {
      visitId,
      status: { in: ["PENDING", "ORDERED", "SAMPLE_COLLECTED", "PROCESSING", "AWAITING_VERIFICATION"] },
    },
  });

  const nextStatus = isDraft
    ? "CONSULTATION_IN_PROGRESS"
    : openLabCount > 0
      ? "WAITING_FOR_LAB"
      : "AWAITING_BILLING";

  await prisma.visit.update({
    where: { id: visitId },
    data: {
      symptoms: str(formData.get("symptoms")),
      medicalHistoryNote: str(formData.get("medicalHistoryNote")),
      examFindings: str(formData.get("examFindings")),
      clinicalAssessment: str(formData.get("clinicalAssessment")),
      diagnosis: str(formData.get("diagnosis")),
      treatmentPlan: str(formData.get("treatmentPlan")),
      clinicalNotes: str(formData.get("clinicalNotes")),
      followUpInstructions: str(formData.get("followUpInstructions")),
      bp: str(formData.get("bp")),
      hr: str(formData.get("hr")),
      temp: str(formData.get("temp")),
      spo2: str(formData.get("spo2")),
      concessionAdvice: num(formData.get("concessionAdvice")),
      concessionNote: str(formData.get("concessionNote")),
      consultedBy: staff?.id ?? visit.consultedBy,
      labReviewedAt: openLabCount === 0 && visit.labOrders.length > 0 ? new Date() : visit.labReviewedAt,
      status: nextStatus,
    },
  });

  if (!isDraft) {
    if (orderedNewLab || openLabCount > 0) {
      await notifyDepartment({
        fromDept: "DOCTOR",
        toDept: "LAB",
        title: `Lab order for ${visit.patient.name}`,
        message: `Visit #${visitId} (${labPriority}) — ${labIds.length || openLabCount} test(s) awaiting sample collection.`,
        visitId,
        patientId: visit.patientId,
      });
    } else {
      await notifyDepartment({
        fromDept: "DOCTOR",
        toDept: "RECEPTION",
        title: `Ready for billing: ${visit.patient.name}`,
        message: `Visit #${visitId} consultation completed by ${visit.doctor.name}.`,
        visitId,
        patientId: visit.patientId,
      });
    }
  }

  await writeAuditLog({
    user: staff,
    action: isDraft ? "CONSULTATION_DRAFT_SAVED" : "CONSULTATION_FINALIZED",
    entityType: "Visit",
    entityId: visitId,
    patientId: visit.patientId,
    visitId,
    newValue: { status: nextStatus, diagnosis: str(formData.get("diagnosis")), labTestsAdded: labIds.length },
  });

  revalidatePath("/doctor");
  revalidatePath("/lab");
  revalidatePath("/billing");
  revalidatePath("/dashboard");
  return { redirect: "/doctor?saved=1" };
}

export async function finalizePrescriptionItem(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const itemId = num(formData.get("itemId"));
  const item = await prisma.prescriptionItem.findUnique({ where: { id: itemId }, include: { visit: true } });
  if (!item) return { redirect: "/doctor" };
  await prisma.prescriptionItem.update({
    where: { id: itemId },
    data: {
      dosage: str(formData.get("dosage")) || item.dosage,
      frequency: str(formData.get("frequency")) || item.frequency,
      duration: str(formData.get("duration")),
      instructions: str(formData.get("instructions")),
      finalized: true,
    },
  });
  await writeAuditLog({
    user: staff,
    action: "PRESCRIPTION_FINALIZED",
    entityType: "PrescriptionItem",
    entityId: itemId,
    patientId: item.visit.patientId,
    visitId: item.visitId,
  });
  revalidatePath("/doctor");
  revalidatePath("/pharmacy");
  return { redirect: "/doctor" };
}

export async function removeDraftPrescriptionItem(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const itemId = num(formData.get("itemId"));
  const item = await prisma.prescriptionItem.findUnique({ where: { id: itemId }, include: { visit: true } });
  if (item && !item.dispensed) {
    await prisma.prescriptionItem.delete({ where: { id: itemId } });
    await writeAuditLog({
      user: staff,
      action: "PRESCRIPTION_REMOVED_BY_DOCTOR",
      entityType: "PrescriptionItem",
      entityId: itemId,
      patientId: item.visit.patientId,
      visitId: item.visitId,
    });
  }
  revalidatePath("/doctor");
  return { redirect: "/doctor" };
}

export async function moveVisitToBilling(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({ where: { id: visitId }, include: { patient: true } });
  if (!visit) badRequest("Visit not found.");

  await Promise.all([
    prisma.prescriptionItem.updateMany({ where: { visitId, finalized: false }, data: { finalized: true } }),
    prisma.labOrder.updateMany({
      where: { visitId, status: { in: ["RELEASED", "COMPLETED", "VERIFIED"] }, reviewedByDoctorAt: null },
      data: { reviewedByDoctorAt: new Date() },
    }),
    prisma.visit.update({
      where: { id: visitId },
      data: { status: "AWAITING_BILLING", labReviewedAt: new Date() },
    }),
  ]);

  await Promise.all([
    notifyDepartment({
      fromDept: "DOCTOR",
      toDept: "RECEPTION",
      title: `Ready for billing: ${visit.patient.name}`,
      message: `Visit #${visitId} finalized after review and forwarded to Reception Billing.`,
      visitId,
      patientId: visit.patientId,
    }),
    writeAuditLog({
      user: staff,
      action: "VISIT_SENT_TO_BILLING",
      entityType: "Visit",
      entityId: visitId,
      patientId: visit.patientId,
      visitId,
    }),
  ]);

  revalidatePath("/doctor");
  revalidatePath("/billing");
  revalidatePath("/dashboard");
  return { redirect: "/doctor?sentToBilling=1" };
}

export async function createRecall(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const patientId = num(formData.get("patientId"));
  const doctorId = num(formData.get("doctorId")) || staff?.doctorId || 0;
  const sourceVisitIdRaw = formData.get("sourceVisitId");
  const sourceVisitId = sourceVisitIdRaw ? num(sourceVisitIdRaw) : null;
  const reason = str(formData.get("reason"));
  const preferredDate = str(formData.get("preferredDate"));
  const priority = str(formData.get("priority")) || "ROUTINE";
  const clinicalInstructions = str(formData.get("clinicalInstructions"));

  if (!patientId || !doctorId || !reason) badRequest("Patient, doctor, and recall reason are required.");
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) badRequest("Patient not found.");

  const recall = await prisma.patientRecall.create({
    data: {
      patientId,
      doctorId,
      sourceVisitId: sourceVisitId || null,
      reason,
      preferredDate,
      priority,
      clinicalInstructions,
      status: "RECEPTION_NOTIFIED",
      createdByStaffId: staff?.id ?? null,
    },
  });

  await Promise.all([
    notifyDepartment({
      fromDept: "DOCTOR",
      toDept: "RECEPTION",
      title: `Patient Recall Requested: ${patient.name}`,
      message: `${priority} priority recall — ${reason}${preferredDate ? ` (Preferred: ${preferredDate})` : ""}.`,
      patientId,
      recallId: recall.id,
    }),
    writeAuditLog({
      user: staff,
      action: "PATIENT_RECALL_CREATED",
      entityType: "PatientRecall",
      entityId: recall.id,
      patientId,
      visitId: sourceVisitId,
      newValue: { reason, preferredDate, priority },
    }),
  ]);

  revalidatePath("/doctor");
  revalidatePath("/reception");
  return { redirect: `/doctor?patientId=${patientId}&recallCreated=1` };
}

// ---------- Laboratory ----------
export async function collectLabSample(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const orderId = num(formData.get("orderId"));
  const sampleId = str(formData.get("sampleId")) || `SMP-${orderId}-${Date.now().toString().slice(-4)}`;
  const sampleType = str(formData.get("sampleType")) || "Blood";

  const order = await prisma.labOrder.findUnique({ where: { id: orderId }, include: { visit: true } });
  if (!order) badRequest("Lab order not found.");

  await prisma.$transaction([
    prisma.labOrder.update({
      where: { id: orderId },
      data: {
        sampleId,
        sampleType,
        sampleCollectedAt: new Date(),
        sampleCollectedBy: staff?.id ?? null,
        status: "SAMPLE_COLLECTED",
      },
    }),
    prisma.visit.update({
      where: { id: order.visitId },
      data: { status: "LAB_PROCESSING" },
    }),
  ]);

  await writeAuditLog({
    user: staff,
    action: "LAB_SAMPLE_COLLECTED",
    entityType: "LabOrder",
    entityId: orderId,
    patientId: order.visit.patientId,
    visitId: order.visitId,
    newValue: { sampleId, sampleType, status: "SAMPLE_COLLECTED" },
  });

  revalidatePath("/lab");
  revalidatePath("/doctor");
  return { redirect: "/lab" };
}

export async function rejectLabSample(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const orderId = num(formData.get("orderId"));
  const rejectionReason = str(formData.get("rejectionReason")) || "Sample rejected by laboratory";
  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: { visit: { include: { patient: true } }, labTest: true },
  });
  if (!order) badRequest("Lab order not found.");

  await prisma.labOrder.update({
    where: { id: orderId },
    data: { status: "REJECTED", rejectionReason },
  });

  await Promise.all([
    notifyDepartment({
      fromDept: "LAB",
      toDept: "DOCTOR",
      title: `Lab sample rejected: ${order.labTest.name}`,
      message: `${order.visit.patient.name} (Visit #${order.visitId}): ${rejectionReason}`,
      visitId: order.visitId,
      patientId: order.visit.patientId,
    }),
    writeAuditLog({
      user: staff,
      action: "LAB_SAMPLE_REJECTED",
      entityType: "LabOrder",
      entityId: orderId,
      patientId: order.visit.patientId,
      visitId: order.visitId,
      reason: rejectionReason,
    }),
  ]);

  revalidatePath("/lab");
  revalidatePath("/doctor");
  return { redirect: "/lab" };
}

export async function saveLabResult(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const orderId = num(formData.get("orderId"));
  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: { visit: { include: { patient: true } }, labTest: true, results: true },
  });
  if (!order) badRequest("Lab order not found.");
  if (order.status === "VERIFIED" || order.status === "RELEASED" || order.status === "COMPLETED") {
    badRequest("Verified or released results cannot be overwritten without an authorized correction reason.");
  }

  for (const prm of order.results) {
    const v = str(formData.get(`param_${prm.id}`));
    if (v !== "") {
      await prisma.labOrderResult.update({ where: { id: prm.id }, data: { result: v } });
    }
  }

  const submitAction = str(formData.get("submitAction")) || "submit"; // "draft" or "submit"
  const nextOrderStatus = submitAction === "draft" ? "PROCESSING" : "AWAITING_VERIFICATION";

  await prisma.labOrder.update({
    where: { id: orderId },
    data: {
      result: str(formData.get("result")),
      observations: str(formData.get("observations")),
      status: nextOrderStatus,
    },
  });

  await prisma.visit.update({
    where: { id: order.visitId },
    data: { status: submitAction === "draft" ? "LAB_PROCESSING" : "RESULTS_AWAITING_VERIFICATION" },
  });

  await writeAuditLog({
    user: staff,
    action: submitAction === "draft" ? "LAB_RESULT_DRAFT" : "LAB_SUBMITTED_FOR_VERIFICATION",
    entityType: "LabOrder",
    entityId: orderId,
    patientId: order.visit.patientId,
    visitId: order.visitId,
    newValue: { status: nextOrderStatus },
  });

  revalidatePath("/lab");
  revalidatePath("/doctor");
  return { redirect: "/lab" };
}

export async function verifyAndReleaseLabResult(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const orderId = num(formData.get("orderId"));
  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: { visit: { include: { patient: true } }, labTest: true },
  });
  if (!order) badRequest("Lab order not found.");

  await prisma.labOrder.update({
    where: { id: orderId },
    data: {
      status: "RELEASED",
      verifiedBy: staff?.id ?? null,
      verifiedAt: new Date(),
      releasedAt: new Date(),
    },
  });

  const remaining = await prisma.labOrder.count({
    where: {
      visitId: order.visitId,
      status: { in: ["PENDING", "ORDERED", "SAMPLE_COLLECTED", "PROCESSING", "AWAITING_VERIFICATION"] },
    },
  });

  if (remaining === 0) {
    // Step 4 of Patient Journey: Verified results return to the Doctor for clinical review.
    await prisma.visit.update({
      where: { id: order.visitId },
      data: { status: "AWAITING_DOCTOR_REVIEW" },
    });
    await notifyDepartment({
      fromDept: "LAB",
      toDept: "DOCTOR",
      title: `Verified lab results ready: ${order.visit.patient.name}`,
      message: `All lab tests for Visit #${order.visitId} are verified and released for doctor review.`,
      visitId: order.visitId,
      patientId: order.visit.patientId,
    });
  }

  await writeAuditLog({
    user: staff,
    action: "LAB_RESULT_VERIFIED_AND_RELEASED",
    entityType: "LabOrder",
    entityId: orderId,
    patientId: order.visit.patientId,
    visitId: order.visitId,
    previousValue: { status: order.status },
    newValue: { status: "RELEASED", remainingOpenTests: remaining },
  });

  revalidatePath("/lab");
  revalidatePath("/doctor");
  revalidatePath("/dashboard");
  return { redirect: "/lab?released=1" };
}

export async function correctLabResult(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const orderId = num(formData.get("orderId"));
  const reason = str(formData.get("reason"));
  if (!reason) return { redirect: "/lab?error=correction-reason-required" };

  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: { visit: true, results: true },
  });
  if (!order) badRequest("Lab order not found.");

  const prevSnapshot = {
    result: order.result,
    observations: order.observations,
    params: order.results.map((r) => ({ id: r.id, parameter: r.parameter, result: r.result })),
  };

  for (const prm of order.results) {
    const v = str(formData.get(`param_${prm.id}`));
    if (v !== "") {
      await prisma.labOrderResult.update({ where: { id: prm.id }, data: { result: v } });
    }
  }

  const newResult = str(formData.get("result")) || order.result;
  const newObs = str(formData.get("observations")) || order.observations;

  await prisma.labOrder.update({
    where: { id: orderId },
    data: {
      result: newResult,
      observations: newObs,
      verifiedBy: staff?.id ?? order.verifiedBy,
      verifiedAt: new Date(),
    },
  });

  await writeAuditLog({
    user: staff,
    action: "LAB_RESULT_CORRECTED",
    entityType: "LabOrder",
    entityId: orderId,
    patientId: order.visit.patientId,
    visitId: order.visitId,
    previousValue: prevSnapshot,
    newValue: { result: newResult, observations: newObs },
    reason,
  });

  revalidatePath("/lab");
  revalidatePath(`/lab-report/${order.visitId}`);
  return { redirect: "/lab?corrected=1" };
}

// Direct lab test without a doctor (walk-in counter)
export async function directLabSale(formData: FormData, staff?: StaffAuthRecord | null) {
  const patient = await findOrCreatePatient(formData);
  const labIds = formData.getAll("labTestId").map((v) => parseInt(String(v), 10)).filter(Boolean);
  const items: {
    name: string;
    qty: number;
    unit: string;
    price: number;
    result: string;
    params?: { name: string; unit: string; range: string; result: string }[];
  }[] = [];
  let total = 0;
  for (const id of labIds) {
    const t = await prisma.labTest.findUnique({ where: { id } });
    if (!t) continue;
    const params = paramsForTest(t.name).map((prm) => ({ name: prm.name, unit: prm.unit, range: prm.range, result: "" }));
    items.push({ name: t.name, qty: 1, unit: "TEST", price: t.price, result: "", params: params.length > 0 ? params : undefined });
    total += t.price;
  }
  if (items.length === 0) return { redirect: "/lab?error=no-test" };
  const sale = await prisma.directSale.create({
    data: {
      patientId: patient.id,
      kind: "LAB",
      items: JSON.stringify(items),
      total,
      paid: false,
      paymentMethod: str(formData.get("paymentMethod")) || "Cash",
    },
  });
  await writeAuditLog({
    user: staff,
    action: "DIRECT_LAB_SALE_CREATED",
    entityType: "DirectSale",
    entityId: sale.id,
    patientId: patient.id,
    newValue: { total, testCount: items.length },
  });
  await notifyDepartment({
    fromDept: "LAB",
    toDept: "RECEPTION",
    title: `Walk-in Lab Receipt #${sale.id} awaiting payment`,
    message: `${patient.name} — direct lab tests (PKR ${total}). Only Reception collects payment.`,
    patientId: patient.id,
  });
  revalidatePath("/lab");
  revalidatePath("/billing");
  return { redirect: `/direct/${sale.id}` };
}

export async function saveDirectLabResult(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const saleId = num(formData.get("saleId"));
  const sale = await prisma.directSale.findUnique({ where: { id: saleId } });
  if (!sale) return { redirect: "/lab" };
  const items = JSON.parse(sale.items || "[]") as {
    name: string;
    qty: number;
    unit: string;
    price: number;
    result: string;
    params?: { name: string; unit: string; range: string; result: string }[];
  }[];
  const idx = num(formData.get("index"));
  if (items[idx]) {
    items[idx].result = str(formData.get("result"));
    const params = items[idx].params || [];
    params.forEach((prm, j) => {
      const v = str(formData.get(`param_${idx}_${j}`));
      if (v !== "") prm.result = v;
    });
    if (params.length > 0 && params.every((prm) => prm.result)) {
      items[idx].result = params.map((prm) => `${prm.name}: ${prm.result}`).join("; ");
    }
  }
  await prisma.directSale.update({ where: { id: saleId }, data: { items: JSON.stringify(items) } });
  await writeAuditLog({
    user: staff,
    action: "DIRECT_LAB_RESULT_SAVED",
    entityType: "DirectSale",
    entityId: saleId,
    patientId: sale.patientId,
  });
  revalidatePath("/lab");
  revalidatePath(`/direct/${saleId}`);
  return { redirect: "/lab" };
}

// ---------- Billing ----------
export async function createBill(formData: FormData, staff?: StaffAuthRecord | null) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { prescriptions: true, labOrders: true, bill: true },
  });
  if (!visit) badRequest("Visit not found.");
  const discount = num(formData.get("discount")) || visit.concessionAdvice || 0;
  const total = calcBillTotal(visit, visit.prescriptions, visit.labOrders, discount);
  const method = str(formData.get("paymentMethod")) || "Cash";

  const bill = await prisma.bill.upsert({
    where: { visitId },
    create: { visitId, discount, paymentMethod: method, total, paidAmount: 0, paid: false, status: "UNPAID" },
    update: { discount, paymentMethod: method, total },
  });

  await prisma.visit.update({
    where: { id: visitId },
    data: { status: bill.paid ? visit.status : "PAYMENT_PENDING" },
  });

  await writeAuditLog({
    user: staff,
    action: "BILL_CREATED_OR_UPDATED",
    entityType: "Bill",
    entityId: bill.id,
    patientId: visit.patientId,
    visitId,
    newValue: { total, discount, method },
  });

  revalidatePath("/billing");
  revalidatePath("/dashboard");
  return { redirect: `/billing/${bill.id}` };
}

export async function takePayment(formData: FormData, staff?: StaffAuthRecord | null) {
  const billId = num(formData.get("billId"));
  const method = str(formData.get("paymentMethod"));
  const note = str(formData.get("note"));
  const creditRelease = formData.get("creditRelease") === "on";

  const existing = await prisma.bill.findUnique({
    where: { id: billId },
    include: { visit: { include: { prescriptions: true, patient: true } } },
  });
  if (!existing) badRequest("Bill not found.");

  const remaining = Math.max(0, existing.total - existing.paidAmount);
  const rawAmount = formData.get("amount");
  const amount = rawAmount !== null && str(rawAmount) !== "" ? num(rawAmount) : remaining;
  if (amount <= 0 && remaining > 0) {
    return { redirect: `/billing/${billId}?error=invalid-amount` };
  }
  const collectAmount = Math.min(amount, remaining > 0 ? remaining : amount);
  const payMethod = method || existing.paymentMethod || "Cash";

  const hasFinalizedRx = existing.visit.prescriptions.some((p) => p.finalized && !p.unavailable);

  await prisma.$transaction(async (tx) => {
    const newPaidAmount = existing.paidAmount + collectAmount;
    const fullyPaid = newPaidAmount >= existing.total;
    const nextBillStatus = fullyPaid ? "PAID" : newPaidAmount > 0 ? "PARTIALLY_PAID" : "UNPAID";

    await tx.bill.update({
      where: { id: billId },
      data: {
        paidAmount: newPaidAmount,
        paid: fullyPaid,
        status: nextBillStatus,
        paymentMethod: payMethod,
      },
    });

    if (collectAmount > 0) {
      await tx.paymentTransaction.create({
        data: {
          billId,
          reference: `PAY-${billId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          kind: "PAYMENT",
          amount: collectAmount,
          method: payMethod,
          note,
          recordedBy: staff?.id ?? null,
        },
      });
    }

    if (fullyPaid || creditRelease) {
      const nextVisitStatus = hasFinalizedRx ? "AWAITING_PHARMACY" : "COMPLETED";
      await tx.visit.update({
        where: { id: existing.visitId },
        data: {
          status: nextVisitStatus,
          ...(nextVisitStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
        },
      });
    }
  });

  if (hasFinalizedRx) {
    await notifyDepartment({
      fromDept: "RECEPTION",
      toDept: "PHARMACY",
      title: `Paid prescription ready: ${existing.visit.patient.name}`,
      message: `Bill #${billId} settled for Visit #${existing.visitId}. Prescription cleared for dispensing.`,
      visitId: existing.visitId,
      patientId: existing.visit.patientId,
    });
  }

  await writeAuditLog({
    user: staff,
    action: "PAYMENT_RECORDED",
    entityType: "Bill",
    entityId: billId,
    patientId: existing.visit.patientId,
    visitId: existing.visitId,
    previousValue: { paidAmount: existing.paidAmount, status: existing.status },
    newValue: { collected: collectAmount, method: payMethod, creditRelease },
    reason: note,
  });

  revalidatePath("/billing");
  revalidatePath(`/billing/${billId}`);
  revalidatePath("/pharmacy");
  revalidatePath("/dashboard");
  return { redirect: `/billing/${billId}?paid=1` };
}

export async function refundBillPayment(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const billId = num(formData.get("billId"));
  const amount = num(formData.get("amount"));
  const reason = str(formData.get("reason"));
  const method = str(formData.get("paymentMethod")) || "Cash";

  if (!reason) return { redirect: `/billing/${billId}?error=refund-reason-required` };

  const bill = await prisma.bill.findUnique({ where: { id: billId }, include: { visit: true } });
  if (!bill) badRequest("Bill not found.");
  if (amount <= 0 || amount > bill.paidAmount) {
    return { redirect: `/billing/${billId}?error=invalid-refund-amount` };
  }

  await prisma.$transaction(async (tx) => {
    const newPaid = Math.max(0, bill.paidAmount - amount);
    const newRefund = bill.refundAmount + amount;
    await tx.bill.update({
      where: { id: billId },
      data: {
        paidAmount: newPaid,
        refundAmount: newRefund,
        refundReason: reason,
        paid: newPaid >= bill.total && newPaid > 0,
        status: newPaid === 0 ? "REFUNDED" : "PARTIALLY_PAID",
      },
    });
    await tx.paymentTransaction.create({
      data: {
        billId,
        reference: `REF-${billId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        kind: "REFUND",
        amount,
        method,
        note: reason,
        recordedBy: staff?.id ?? null,
      },
    });
  });

  await writeAuditLog({
    user: staff,
    action: "PAYMENT_REFUNDED",
    entityType: "Bill",
    entityId: billId,
    patientId: bill.visit.patientId,
    visitId: bill.visitId,
    previousValue: { paidAmount: bill.paidAmount, status: bill.status },
    newValue: { refunded: amount },
    reason,
  });

  revalidatePath("/billing");
  revalidatePath(`/billing/${billId}`);
  revalidatePath("/dashboard");
  return { redirect: `/billing/${billId}?refunded=1` };
}

export async function removePrescriptionItem(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("itemId"));
  const billId = num(formData.get("billId"));
  const item = await prisma.prescriptionItem.findUnique({ where: { id }, include: { visit: true } });
  if (item && !item.dispensed) {
    await prisma.prescriptionItem.delete({ where: { id } });
    await recalcBill(item.visitId);
    await writeAuditLog({
      user: staff,
      action: "BILL_PRESCRIPTION_ITEM_REMOVED",
      entityType: "PrescriptionItem",
      entityId: id,
      patientId: item.visit.patientId,
      visitId: item.visitId,
    });
  }
  revalidatePath("/billing");
  return { redirect: `/billing/${billId}` };
}

export async function removeLabOrder(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("orderId"));
  const billId = num(formData.get("billId"));
  const order = await prisma.labOrder.findUnique({ where: { id }, include: { visit: true } });
  if (order) {
    await prisma.labOrder.delete({ where: { id } });
    await recalcBill(order.visitId);
    await writeAuditLog({
      user: staff,
      action: "BILL_LAB_ORDER_REMOVED",
      entityType: "LabOrder",
      entityId: id,
      patientId: order.visit.patientId,
      visitId: order.visitId,
    });
  }
  revalidatePath("/billing");
  return { redirect: `/billing/${billId}` };
}

export async function updateBillDiscount(formData: FormData, staff?: StaffAuthRecord | null) {
  const billId = num(formData.get("billId"));
  const bill = await prisma.bill.findUnique({ where: { id: billId }, include: { visit: true } });
  if (!bill) return { redirect: "/billing" };
  const discount = Math.max(0, num(formData.get("discount")));
  await prisma.bill.update({ where: { id: billId }, data: { discount } });
  await recalcBill(bill.visitId);
  await writeAuditLog({
    user: staff,
    action: "BILL_DISCOUNT_UPDATED",
    entityType: "Bill",
    entityId: billId,
    patientId: bill.visit.patientId,
    visitId: bill.visitId,
    previousValue: { discount: bill.discount },
    newValue: { discount },
  });
  revalidatePath("/billing");
  return { redirect: `/billing/${billId}` };
}

export async function addMedicineToVisit(formData: FormData, staff?: StaffAuthRecord | null) {
  const visitId = num(formData.get("visitId"));
  const medId = num(formData.get("medicineId"));
  const qty = num(formData.get("qty"), 1) || 1;
  const unit = str(formData.get("unit")) === "BOX" ? "BOX" : "TABLET";
  const med = await prisma.medicine.findUnique({ where: { id: medId } });
  if (!med) return { redirect: "/billing" };
  const unitPrice =
    unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
  const created = await prisma.prescriptionItem.create({
    data: {
      visitId,
      medicineId: med.id,
      qty,
      unit,
      price: unitPrice,
      dosage: str(formData.get("dosage")),
      duration: str(formData.get("duration")),
      finalized: true,
    },
  });
  await recalcBill(visitId);
  const bill = await prisma.bill.findUnique({ where: { visitId } });
  await writeAuditLog({
    user: staff,
    action: "PRESCRIPTION_ADDED_BY_DOCTOR",
    entityType: "PrescriptionItem",
    entityId: created.id,
    visitId,
    newValue: { medicine: med.brandName, qty, unit },
  });
  revalidatePath("/billing");
  revalidatePath("/pharmacy");
  return { redirect: bill ? `/billing/${bill.id}` : "/billing" };
}

// ---------- Pharmacy ----------
export async function dispenseMedicines(formData: FormData, staff?: StaffAuthRecord | null) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { prescriptions: { include: { medicine: true } }, bill: true, patient: true },
  });
  if (!visit) badRequest("Visit not found.");
  if (!visit.bill || (!visit.bill.paid && visit.bill.status !== "PAID")) {
    return { redirect: "/pharmacy?error=unpaid" };
  }

  await prisma.$transaction(async (tx) => {
    for (const item of visit.prescriptions) {
      if (!item.finalized || item.dispensed || item.unavailable) continue;

      const remainingQty = Math.max(0, item.qty - item.dispensedQty);
      if (remainingQty === 0) continue;

      const reqRaw = formData.get(`dispenseQty_${item.id}`);
      const dispenseQty = reqRaw !== null && str(reqRaw) !== "" ? Math.min(remainingQty, Math.max(0, num(reqRaw))) : remainingQty;
      if (dispenseQty === 0) continue;

      const batchNo = str(formData.get(`batch_${item.id}`));
      const med = await tx.medicine.findUnique({ where: { id: item.medicineId } });
      if (!med) continue;

      const deduct = item.unit === "BOX" ? dispenseQty * Math.max(1, med.tabletsPerPack) : dispenseQty;
      if (med.stock < deduct) {
        badRequest(`Insufficient stock for ${med.brandName}: available ${med.stock}, required ${deduct}.`);
      }

      const newBalance = med.stock - deduct;
      await tx.medicine.update({ where: { id: med.id }, data: { stock: newBalance } });

      const newDispensedQty = item.dispensedQty + dispenseQty;
      await tx.prescriptionItem.update({
        where: { id: item.id },
        data: {
          dispensedQty: newDispensedQty,
          dispensed: newDispensedQty >= item.qty,
          batchNo: batchNo || item.batchNo,
          dispensedAt: new Date(),
          dispensedBy: staff?.id ?? null,
        },
      });

      await tx.stockMovement.create({
        data: {
          medicineId: med.id,
          batchNo,
          kind: "DISPENSE",
          delta: -deduct,
          balanceAfter: newBalance,
          reference: `Visit #${visitId}`,
          staffId: staff?.id ?? null,
          note: `Dispensed to ${visit.patient.name}`,
        },
      });
    }

    const updatedItems = await tx.prescriptionItem.findMany({ where: { visitId, finalized: true, unavailable: false } });
    const allDispensed = updatedItems.every((i) => i.dispensed);
    await tx.visit.update({
      where: { id: visitId },
      data: {
        status: allDispensed ? "COMPLETED" : "PARTIALLY_DISPENSED",
        ...(allDispensed ? { completedAt: new Date() } : {}),
      },
    });
  });

  await writeAuditLog({
    user: staff,
    action: "PHARMACY_MEDICINES_DISPENSED",
    entityType: "Visit",
    entityId: visitId,
    patientId: visit.patientId,
    visitId,
  });

  revalidatePath("/pharmacy");
  revalidatePath("/dashboard");
  return { redirect: "/pharmacy?dispensed=1" };
}

export async function flagMedicineUnavailable(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const itemId = num(formData.get("itemId"));
  const note = str(formData.get("note")) || "Out of stock in clinic pharmacy — clarification/substitution requested.";
  const item = await prisma.prescriptionItem.findUnique({
    where: { id: itemId },
    include: { visit: { include: { patient: true } }, medicine: true },
  });
  if (!item) return { redirect: "/pharmacy" };

  await prisma.prescriptionItem.update({
    where: { id: itemId },
    data: { unavailable: true, unavailableNote: note },
  });

  await Promise.all([
    notifyDepartment({
      fromDept: "PHARMACY",
      toDept: "DOCTOR",
      title: `Medicine unavailable: ${item.medicine.brandName}`,
      message: `${item.visit.patient.name} (Visit #${item.visitId}): ${note}`,
      visitId: item.visitId,
      patientId: item.visit.patientId,
    }),
    writeAuditLog({
      user: staff,
      action: "PHARMACY_MEDICINE_UNAVAILABLE_FLAGGED",
      entityType: "PrescriptionItem",
      entityId: itemId,
      patientId: item.visit.patientId,
      visitId: item.visitId,
      reason: note,
    }),
  ]);

  revalidatePath("/pharmacy");
  revalidatePath("/doctor");
  return { redirect: "/pharmacy?flagged=1" };
}

async function findOrCreatePatient(formData: FormData) {
  const name = str(formData.get("name"));
  const fatherName = str(formData.get("fatherName"));
  const cnic = str(formData.get("cnic"));
  const rawPhone = str(formData.get("phone"));
  const phone = normalizePhone(rawPhone) || rawPhone;

  const existing = await findMatchingPatient(prisma, { name, fatherName, cnic, phone });
  if (existing) {
    if ((!existing.fatherName && fatherName) || (!existing.cnic && cnic)) {
      return prisma.patient.update({
        where: { id: existing.id },
        data: {
          ...(!existing.fatherName && fatherName ? { fatherName } : {}),
          ...(!existing.cnic && cnic ? { cnic } : {}),
        },
      });
    }
    return existing;
  }

  return prisma.patient.create({
    data: {
      name,
      fatherName,
      cnic,
      phone,
      address: str(formData.get("address")),
      age: num(formData.get("age")),
      gender: str(formData.get("gender")) || "Male",
    },
  });
}

// Direct pharmacy sale without a doctor (enforces non-negative stock + logs StockMovement)
export async function directPharmacySale(formData: FormData, staff?: StaffAuthRecord | null) {
  const patient = await findOrCreatePatient(formData);
  const items: { name: string; qty: number; unit: string; price: number; result: string }[] = [];
  let total = 0;

  await prisma.$transaction(async (tx) => {
    for (let i = 1; i <= 5; i++) {
      const medId = parseInt(String(formData.get(`medicineId${i}`) ?? ""), 10);
      if (!medId) continue;
      const qty = parseInt(String(formData.get(`qty${i}`) ?? "1"), 10) || 1;
      const unit = str(formData.get(`unit${i}`)) === "BOX" ? "BOX" : "TABLET";
      const med = await tx.medicine.findUnique({ where: { id: medId } });
      if (!med) continue;
      const deduct = unit === "BOX" ? qty * Math.max(1, med.tabletsPerPack) : qty;
      if (med.stock < deduct) {
        badRequest(`Insufficient stock for ${med.brandName}: available ${med.stock}, requested ${deduct}.`);
      }
      const unitPrice =
        unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
      items.push({ name: `${med.brandName} (${med.generic} ${med.strength})`, qty, unit, price: unitPrice, result: "" });
      total += unitPrice * qty;
      const newBalance = med.stock - deduct;
      await tx.medicine.update({ where: { id: med.id }, data: { stock: newBalance } });
      await tx.stockMovement.create({
        data: {
          medicineId: med.id,
          kind: "DIRECT_SALE",
          delta: -deduct,
          balanceAfter: newBalance,
          reference: `Direct Pharmacy (${patient.name})`,
          staffId: staff?.id ?? null,
        },
      });
    }
  });

  if (items.length === 0) return { redirect: "/pharmacy?error=no-medicine" };
  const canCollectNow = hasPermission(staff, "BILLING_COLLECT");
  const sale = await prisma.directSale.create({
    data: {
      patientId: patient.id,
      kind: "PHARMACY",
      items: JSON.stringify(items),
      total,
      paid: canCollectNow,
      paymentMethod: str(formData.get("paymentMethod")) || "Cash",
    },
  });
  if (!canCollectNow) {
    await notifyDepartment({
      fromDept: "PHARMACY",
      toDept: "RECEPTION",
      title: `Walk-in Pharmacy Receipt #${sale.id} awaiting payment`,
      message: `${patient.name} — direct pharmacy order (PKR ${total}). Reception must collect payment.`,
      patientId: patient.id,
    });
  }
  await writeAuditLog({
    user: staff,
    action: "DIRECT_PHARMACY_SALE",
    entityType: "DirectSale",
    entityId: sale.id,
    patientId: patient.id,
    newValue: { total, itemCount: items.length, paid: canCollectNow },
  });
  revalidatePath("/pharmacy");
  revalidatePath("/billing");
  return { redirect: `/direct/${sale.id}` };
}

export async function markDirectSalePaid(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  const saleId = num(formData.get("saleId"));
  const backRaw = str(formData.get("back"));
  const back = backRaw === "/lab" || backRaw === "/pharmacy" || backRaw === "/billing" ? backRaw : "/billing";
  const method = str(formData.get("paymentMethod"));
  const sale = await prisma.directSale.update({
    where: { id: saleId },
    data: {
      paid: true,
      ...(method ? { paymentMethod: method } : {}),
    },
  });
  await writeAuditLog({
    user: staff,
    action: "DIRECT_SALE_MARKED_PAID",
    entityType: "DirectSale",
    entityId: saleId,
    patientId: sale.patientId,
    newValue: { paid: true, paymentMethod: sale.paymentMethod },
  });
  revalidatePath("/lab");
  revalidatePath("/pharmacy");
  revalidatePath("/billing");
  revalidatePath(`/direct/${saleId}`);
  revalidatePath("/dashboard");
  return { redirect: `${back}?directPaid=${saleId}` };
}

// ---------- Staff login / Admin Staff Management ----------
export async function logoutStaff(): Promise<HandlerResult> {
  cookies().delete("amc-staff");
  return { redirect: "/" };
}

export async function addStaff(formData: FormData, staff?: StaffAuthRecord | null) {
  const name = str(formData.get("name"));
  const username = str(formData.get("username")).trim().toLowerCase() || usernameFromName(name);
  const password = str(formData.get("password"));
  const created = await prisma.staff.create({
    data: {
      name,
      username,
      passwordHash: password ? hashPassword(password) : "",
      role: str(formData.get("role")) || "OTHER",
      department: str(formData.get("department")),
      about: str(formData.get("about")),
      photoUrl: str(formData.get("photoUrl")),
      phone: str(formData.get("phone")),
      showOnHome: formData.get("showOnHome") === "on",
      canReceptionBilling: formData.get("canReceptionBilling") === "on",
      canVerifyLab: formData.get("canVerifyLab") === "on",
    },
  });
  await writeAuditLog({
    user: staff,
    action: "ADMIN_STAFF_CREATED",
    entityType: "Staff",
    entityId: created.id,
    newValue: { username: created.username, role: created.role },
  });
  revalidatePath("/admin");
  revalidatePath("/staff-login");
  return { redirect: "/admin" };
}

export async function updateStaff(formData: FormData, staff?: StaffAuthRecord | null) {
  const password = str(formData.get("password"));
  const username = str(formData.get("username")).trim().toLowerCase();
  const id = num(formData.get("id"));
  const target = await prisma.staff.findUnique({ where: { id } });
  if (target?.role === "ADMIN" && (str(formData.get("role")) !== "ADMIN" || formData.get("active") !== "on")) {
    const adminCount = await prisma.staff.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) return { redirect: "/admin?error=last-admin" };
  }
  const newPhotoUrl = str(formData.get("photoUrl"));
  const updated = await prisma.staff.update({
    where: { id },
    data: {
      name: str(formData.get("name")),
      username: username || undefined,
      passwordHash: password ? hashPassword(password) : undefined,
      role: str(formData.get("role")),
      department: str(formData.get("department")),
      about: str(formData.get("about")),
      photoUrl: newPhotoUrl,
      phone: str(formData.get("phone")),
      showOnHome: formData.get("showOnHome") === "on",
      canReceptionBilling: formData.get("canReceptionBilling") === "on",
      canVerifyLab: formData.get("canVerifyLab") === "on",
      active: formData.get("active") === "on",
    },
  });
  if (target?.photoUrl && target.photoUrl !== newPhotoUrl) await deleteFromB2(target.photoUrl);
  await writeAuditLog({
    user: staff,
    action: "ADMIN_STAFF_UPDATED",
    entityType: "Staff",
    entityId: id,
    previousValue: { role: target?.role, active: target?.active },
    newValue: { role: updated.role, active: updated.active, canVerifyLab: updated.canVerifyLab },
  });
  revalidatePath("/admin");
  return { redirect: "/admin" };
}

export async function deleteStaff(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("id"));
  const target = await prisma.staff.findUnique({ where: { id } });
  if (target?.role === "ADMIN") {
    const adminCount = await prisma.staff.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) return { redirect: "/admin?error=last-admin" };
  }
  await prisma.staff.delete({ where: { id } });
  if (target?.photoUrl) await deleteFromB2(target.photoUrl);
  await writeAuditLog({
    user: staff,
    action: "ADMIN_STAFF_DELETED",
    entityType: "Staff",
    entityId: id,
    previousValue: { name: target?.name, username: target?.username, role: target?.role },
  });
  revalidatePath("/admin");
  return { redirect: "/admin" };
}

// ---------- Admin / Doctors / Catalogue ----------
async function assertMainDoctorSlots(idToExclude?: number) {
  const count = await prisma.doctor.count({
    where: { mainDoctor: true, ...(idToExclude ? { id: { not: idToExclude } } : {}) },
  });
  return count < 2;
}

export async function addDoctor(formData: FormData, staff?: StaffAuthRecord | null) {
  const wantMain = formData.get("mainDoctor") === "on";
  if (wantMain && !(await assertMainDoctorSlots())) {
    return { redirect: "/admin?error=main-doctors" };
  }
  const doctor = await prisma.doctor.create({
    data: {
      name: str(formData.get("name")),
      department: str(formData.get("department")),
      fee: num(formData.get("fee"), 500),
      qualification: str(formData.get("qualification")),
      about: str(formData.get("about")),
      photoUrl: str(formData.get("photoUrl")),
      showOnHome: formData.get("showOnHome") === "on",
      mainDoctor: wantMain,
    },
  });
  const loginError = await syncDoctorLogin(doctor, str(formData.get("loginUsername")), str(formData.get("loginPassword")));
  if (loginError) return { redirect: loginError };
  await writeAuditLog({
    user: staff,
    action: "ADMIN_DOCTOR_ADDED",
    entityType: "Doctor",
    entityId: doctor.id,
    newValue: { name: doctor.name, department: doctor.department, fee: doctor.fee },
  });
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin" };
}

export async function updateDoctor(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("id"));
  const wantMain = formData.get("mainDoctor") === "on";
  if (wantMain && !(await assertMainDoctorSlots(id))) {
    return { redirect: "/admin?error=main-doctors" };
  }
  const old = await prisma.doctor.findUnique({ where: { id } });
  const newPhotoUrl = str(formData.get("photoUrl"));
  const doctor = await prisma.doctor.update({
    where: { id },
    data: {
      name: str(formData.get("name")),
      department: str(formData.get("department")),
      fee: num(formData.get("fee"), 500),
      qualification: str(formData.get("qualification")),
      about: str(formData.get("about")),
      photoUrl: newPhotoUrl,
      showOnHome: formData.get("showOnHome") === "on",
      mainDoctor: wantMain,
      active: formData.get("active") === "on",
    },
  });
  const loginError = await syncDoctorLogin(doctor, str(formData.get("loginUsername")), str(formData.get("loginPassword")));
  if (loginError) return { redirect: loginError };
  if (old?.photoUrl && old.photoUrl !== newPhotoUrl) await deleteFromB2(old.photoUrl);
  await writeAuditLog({
    user: staff,
    action: "ADMIN_DOCTOR_UPDATED",
    entityType: "Doctor",
    entityId: id,
    newValue: { name: doctor.name, fee: doctor.fee, active: doctor.active },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin" };
}

export async function deleteDoctor(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("id"));
  const old = await prisma.doctor.findUnique({ where: { id } });
  await prisma.staff.deleteMany({ where: { doctorId: id } });
  await prisma.doctor.delete({ where: { id } });
  if (old?.photoUrl) await deleteFromB2(old.photoUrl);
  await writeAuditLog({
    user: staff,
    action: "ADMIN_DOCTOR_DELETED",
    entityType: "Doctor",
    entityId: id,
    previousValue: { name: old?.name },
  });
  revalidatePath("/admin");
  return { redirect: "/admin" };
}

async function syncDoctorLogin(
  doctor: { id: number; name: string; department: string },
  usernameRaw: string,
  passwordRaw: string
): Promise<string | null> {
  const username = usernameRaw.trim().toLowerCase();
  const password = passwordRaw;
  const linked = await prisma.staff.findFirst({ where: { doctorId: doctor.id } });
  if (!linked && !username) return null;
  if (!linked && username && !password) return "/admin?error=login-password";
  if (username) {
    const taken = await prisma.staff.findFirst({
      where: { username, ...(linked ? { id: { not: linked.id } } : {}) },
    });
    if (taken) return "/admin?error=login-username";
  }
  if (linked) {
    await prisma.staff.update({
      where: { id: linked.id },
      data: {
        name: doctor.name,
        department: doctor.department,
        ...(username ? { username } : {}),
        ...(password ? { passwordHash: hashPassword(password) } : {}),
      },
    });
  } else {
    await prisma.staff.create({
      data: {
        name: doctor.name,
        username,
        passwordHash: hashPassword(password),
        role: "DOCTOR",
        department: doctor.department,
        doctorId: doctor.id,
      },
    });
  }
  return null;
}

export async function addLabTest(formData: FormData, staff?: StaffAuthRecord | null) {
  const t = await prisma.labTest.create({
    data: {
      name: str(formData.get("name")),
      category: str(formData.get("category")) || "Blood",
      price: num(formData.get("price")),
      normalRange: str(formData.get("normalRange")),
    },
  });
  await writeAuditLog({ user: staff, action: "ADMIN_LABTEST_ADDED", entityType: "LabTest", entityId: t.id, newValue: t.name });
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/laboratory");
  return { redirect: "/admin" };
}

export async function updateLabTest(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("id"));
  const t = await prisma.labTest.update({
    where: { id },
    data: {
      name: str(formData.get("name")),
      category: str(formData.get("category")) || "Blood",
      price: num(formData.get("price")),
      normalRange: str(formData.get("normalRange")),
    },
  });
  await writeAuditLog({ user: staff, action: "ADMIN_LABTEST_UPDATED", entityType: "LabTest", entityId: id, newValue: { price: t.price } });
  revalidatePath("/admin");
  revalidatePath("/laboratory");
  return { redirect: "/admin" };
}

export async function deleteLabTest(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("id"));
  await prisma.labTest.delete({ where: { id } });
  await writeAuditLog({ user: staff, action: "ADMIN_LABTEST_DELETED", entityType: "LabTest", entityId: id });
  revalidatePath("/admin");
  revalidatePath("/laboratory");
  return { redirect: "/admin" };
}

export async function addMedicine(formData: FormData, staff?: StaffAuthRecord | null) {
  const backRaw = str(formData.get("returnTo"));
  const back = backRaw === "/pharmacy" ? "/pharmacy" : "/admin";
  const stock = Math.max(0, num(formData.get("stock")));
  const m = await prisma.medicine.create({
    data: {
      brandName: str(formData.get("brandName")),
      generic: str(formData.get("generic")),
      strength: str(formData.get("strength")),
      category: str(formData.get("category")) || "General",
      dosageForm: str(formData.get("dosageForm")) || "Tablet",
      manufacturer: str(formData.get("manufacturer")),
      supplier: str(formData.get("supplier")),
      purchasePrice: num(formData.get("purchasePrice")),
      expiry: str(formData.get("expiry")),
      stock,
      price: num(formData.get("price")),
      packSize: str(formData.get("packSize")) || "10 tablets",
      tabletsPerPack: num(formData.get("tabletsPerPack"), 10) || 10,
    },
  });
  if (stock > 0) {
    await prisma.stockMovement.create({
      data: { medicineId: m.id, kind: "PURCHASE", delta: stock, balanceAfter: stock, reference: "Initial stock", staffId: staff?.id ?? null },
    });
  }
  await writeAuditLog({ user: staff, action: "MEDICINE_ADDED", entityType: "Medicine", entityId: m.id, newValue: m.brandName });
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
  return { redirect: `${back}?medSaved=added` };
}

export async function updateMedicine(formData: FormData, staff?: StaffAuthRecord | null) {
  const backRaw = str(formData.get("returnTo"));
  const back = backRaw === "/pharmacy" ? "/pharmacy" : "/admin";
  const id = num(formData.get("id"));
  const old = await prisma.medicine.findUnique({ where: { id } });
  const nextStock = Math.max(0, num(formData.get("stock")));
  const supplier = str(formData.get("supplier"));
  const purchaseRaw = formData.get("purchasePrice");
  const m = await prisma.medicine.update({
    where: { id },
    data: {
      brandName: str(formData.get("brandName")),
      generic: str(formData.get("generic")),
      strength: str(formData.get("strength")),
      category: str(formData.get("category")) || "General",
      dosageForm: str(formData.get("dosageForm")) || "Tablet",
      manufacturer: str(formData.get("manufacturer")),
      ...(supplier !== "" ? { supplier } : {}),
      ...(purchaseRaw !== null && str(purchaseRaw) !== "" ? { purchasePrice: num(purchaseRaw) } : {}),
      expiry: str(formData.get("expiry")),
      stock: nextStock,
      price: num(formData.get("price")),
      packSize: str(formData.get("packSize")) || "10 tablets",
      tabletsPerPack: num(formData.get("tabletsPerPack"), 10) || 10,
    },
  });
  if (old && old.stock !== nextStock) {
    await prisma.stockMovement.create({
      data: {
        medicineId: id,
        kind: "ADJUSTMENT",
        delta: nextStock - old.stock,
        balanceAfter: nextStock,
        reference: staff?.role === "PHARMACIST" ? "Pharmacy stock/edit update" : "Admin stock update",
        staffId: staff?.id ?? null,
      },
    });
  }
  await writeAuditLog({ user: staff, action: "MEDICINE_UPDATED", entityType: "Medicine", entityId: id, newValue: { price: m.price, stock: m.stock } });
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
  return { redirect: `${back}?medSaved=updated` };
}

export async function deleteMedicine(formData: FormData, staff?: StaffAuthRecord | null) {
  const backRaw = str(formData.get("returnTo"));
  const back = backRaw === "/pharmacy" ? "/pharmacy" : "/admin";
  const id = num(formData.get("id"));
  const usedCount = await prisma.prescriptionItem.count({ where: { medicineId: id } });
  if (usedCount > 0) {
    return { redirect: `${back}?error=medicine-in-use` };
  }
  await prisma.medicine.delete({ where: { id } });
  await writeAuditLog({ user: staff, action: "MEDICINE_DELETED", entityType: "Medicine", entityId: id });
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
  return { redirect: `${back}?medSaved=deleted` };
}

export async function updateMedicineStock(formData: FormData, staff?: StaffAuthRecord | null) {
  const id = num(formData.get("id"));
  const nextStock = Math.max(0, num(formData.get("stock")));
  const batchNo = str(formData.get("batchNo"));
  const expiry = str(formData.get("expiry"));
  const supplier = str(formData.get("supplier"));
  const old = await prisma.medicine.findUnique({ where: { id } });
  if (!old) return { redirect: "/pharmacy" };

  await prisma.$transaction(async (tx) => {
    await tx.medicine.update({
      where: { id },
      data: {
        stock: nextStock,
        ...(expiry ? { expiry } : {}),
        ...(supplier ? { supplier } : {}),
      },
    });
    if (batchNo && nextStock > old.stock) {
      await tx.medicineBatch.create({
        data: { medicineId: id, batchNo, expiry, qty: nextStock - old.stock, supplier },
      });
    }
    await tx.stockMovement.create({
      data: {
        medicineId: id,
        batchNo,
        kind: nextStock >= old.stock ? "PURCHASE" : "ADJUSTMENT",
        delta: nextStock - old.stock,
        balanceAfter: nextStock,
        reference: "Pharmacy stock update",
        staffId: staff?.id ?? null,
      },
    });
  });

  await writeAuditLog({
    user: staff,
    action: "PHARMACY_STOCK_UPDATED",
    entityType: "Medicine",
    entityId: id,
    previousValue: { stock: old.stock },
    newValue: { stock: nextStock, batchNo },
  });

  revalidatePath("/pharmacy");
  revalidatePath("/setup");
  return { redirect: "/pharmacy" };
}

export async function clearClinicData(formData: FormData, staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  if (formData.get("confirm") !== "on") return { redirect: "/admin?error=confirm" };
  await prisma.$transaction([
    prisma.patientRecall.deleteMany({}),
    prisma.workflowNotification.deleteMany({}),
    prisma.visit.deleteMany({}),
    prisma.directSale.deleteMany({}),
    prisma.appointment.deleteMany({}),
    prisma.patient.deleteMany({}),
    prisma.doctor.deleteMany({}),
  ]);
  await prisma.clinicSetting.upsert({ where: { key: "doctors_seeded" }, update: { value: "1" }, create: { key: "doctors_seeded", value: "1" } });
  await writeAuditLog({
    user: staff,
    action: "ADMIN_CLEAR_CLINIC_DATA",
    reason: "Admin confirmed clearing all patients and doctors",
  });
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/reception");
  revalidatePath("/doctor");
  revalidatePath("/lab");
  revalidatePath("/billing");
  revalidatePath("/pharmacy");
  revalidatePath("/appointments");
  return { redirect: "/admin?cleared=1" };
}

export async function uploadHomepagePhoto(formData: FormData, staff?: StaffAuthRecord | null) {
  const file = formData.get("photo");
  if (!file || typeof file === "string" || file.size === 0) return { redirect: "/admin?error=photo" };
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return { redirect: "/admin?error=photo" };
  if (file.size > 2 * 1024 * 1024) return { redirect: "/admin?error=photo-large" };
  if (!isB2Configured()) return { redirect: "/admin?error=b2-not-configured" };

  const buf = Buffer.from(await file.arrayBuffer());
  let url: string;
  try {
    url = await uploadToB2(buf, file.type, "homepage");
  } catch (e) {
    console.error("Homepage photo B2 upload failed:", e);
    return { redirect: "/admin?error=b2-upload-failed" };
  }
  const old = await prisma.clinicSetting.findUnique({ where: { key: "homepagePhotoUrl" } });
  await prisma.clinicSetting.upsert({ where: { key: "homepagePhotoUrl" }, update: { value: url }, create: { key: "homepagePhotoUrl", value: url } });
  if (old?.value && old.value !== url) await deleteFromB2(old.value);
  await writeAuditLog({ user: staff, action: "ADMIN_HOMEPAGE_PHOTO_UPLOADED", newValue: url });
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: `/admin?photo=uploaded${str(formData.get("crop")) ? `&crop=${encodeURIComponent(str(formData.get("crop")))}` : ""}` };
}

export async function migrateHomepagePhotoToB2(staff?: StaffAuthRecord | null): Promise<HandlerResult> {
  if (!isB2Configured()) return { redirect: "/admin?error=b2-not-configured" };
  const row = await prisma.clinicSetting.findUnique({ where: { key: "homepagePhotoUrl" } });
  const val = row?.value || "";
  if (!val.startsWith("data:")) return { redirect: "/admin" };
  const m = val.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!m) return { redirect: "/admin?error=photo" };
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > 2 * 1024 * 1024) return { redirect: "/admin?error=photo-large" };
  let url: string;
  try {
    url = await uploadToB2(buf, m[1], "homepage");
  } catch (e) {
    console.error("Homepage photo B2 migration failed:", e);
    return { redirect: "/admin?error=b2-upload-failed" };
  }
  await prisma.clinicSetting.update({ where: { key: "homepagePhotoUrl" }, data: { value: url } });
  await writeAuditLog({ user: staff, action: "ADMIN_HOMEPAGE_PHOTO_MIGRATED", newValue: url });
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin?photo=migrated" };
}

export async function updateSettings(formData: FormData, staff?: StaffAuthRecord | null) {
  const photoUrl = str(formData.get("homepagePhotoUrl"));
  if (photoUrl.startsWith("data:")) {
    return { redirect: "/admin?error=photo-data-url" };
  }
  const pairs: [string, string][] = [
    ["registrationFee", str(formData.get("registrationFee"))],
    ["clinicPhone", str(formData.get("clinicPhone"))],
    ["clinicAddress", str(formData.get("clinicAddress"))],
    ["clinicTimings", str(formData.get("clinicTimings"))],
    ["homepagePhotoUrl", photoUrl],
    ["departmentStatus", departmentStatusJson(formData)],
    ["departmentGynecologySpecialist", str(formData.get("departmentGynecologySpecialist"))],
    ["departmentGynecologyQualifications", str(formData.get("departmentGynecologyQualifications"))],
    ["departmentGynecologyFee", str(formData.get("departmentGynecologyFee"))],
    ["departmentGynecologyAvailability", str(formData.get("departmentGynecologyAvailability"))],
    ["departmentGynecologyDescription", str(formData.get("departmentGynecologyDescription"))],
  ];
  let savedDepartments = false;
  for (const [key, value] of pairs) {
    if (value) {
      await prisma.clinicSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
      if (key.startsWith("department")) savedDepartments = true;
    }
  }
  await writeAuditLog({ user: staff, action: "ADMIN_SETTINGS_UPDATED", newValue: { savedDepartments } });
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/departments");
  revalidatePath("/doctors");
  revalidatePath("/appointments");
  revalidatePath("/fees");
  revalidatePath("/contact");
  return { redirect: savedDepartments ? "/admin?saved=departments" : "/admin" };
}

export async function markNotificationRead(formData: FormData): Promise<HandlerResult> {
  const id = num(formData.get("id"));
  const back = str(formData.get("back")) || "/dashboard";
  if (id) {
    await prisma.workflowNotification.update({ where: { id }, data: { read: true } });
  }
  revalidatePath(back);
  return { redirect: back };
}

function departmentStatusJson(formData: FormData): string {
  const raw = str(formData.get("departmentStatus"));
  if (raw) {
    try {
      JSON.parse(raw);
      return raw;
    } catch {
      return "";
    }
  }
  const obj: Record<string, string> = {};
  let any = false;
  for (const dep of DEPARTMENTS) {
    const v = str(formData.get(`departmentStatus_${dep.name}`));
    if (v === "ACTIVE" || v === "COMING_SOON" || v === "TEMPORARILY_UNAVAILABLE") {
      obj[dep.name] = v;
      any = true;
    }
  }
  return any ? JSON.stringify(obj) : "";
}
