"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";

function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
}
function str(v: FormDataEntryValue | null): string {
  return String(v ?? "").trim();
}

// ---------- Reception ----------
export async function registerPatient(formData: FormData) {
  const patient = await prisma.patient.create({
    data: {
      name: str(formData.get("name")),
      fatherName: str(formData.get("fatherName")),
      cnic: str(formData.get("cnic")),
      phone: str(formData.get("phone")),
      address: str(formData.get("address")),
      age: num(formData.get("age")),
      gender: str(formData.get("gender")) || "Male",
    },
  });
  revalidatePath("/reception");
  redirect(`/reception?patient=${patient.id}`);
}

export async function startVisit(formData: FormData) {
  const patientId = num(formData.get("patientId"));
  const doctorId = num(formData.get("doctorId"));
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw new Error("Doctor not found");
  const appointmentIdRaw = formData.get("appointmentId");
  const appointmentId = appointmentIdRaw ? num(appointmentIdRaw) : null;
  const visit = await prisma.visit.create({
    data: {
      patientId,
      doctorId,
      registrationFee: num(formData.get("registrationFee"), 200),
      consultationFee: doctor.fee,
      status: "DOCTOR",
      appointmentId: appointmentId || undefined,
    },
  });
  if (appointmentId) {
    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: "CHECKED_IN" },
    });
  }
  revalidatePath("/reception");
  revalidatePath("/doctor");
  redirect("/doctor");
  void visit;
}

// ---------- Appointments (online + reception) ----------
export async function bookAppointment(formData: FormData) {
  const doctorId = num(formData.get("doctorId"));
  const date = str(formData.get("date"));
  const time = str(formData.get("time"));
  const existing = await prisma.appointment.findFirst({
    where: { doctorId, date, time, status: "SCHEDULED" },
  });
  if (existing) {
    redirect("/appointments?error=slot-taken");
  }
  await prisma.appointment.create({
    data: {
      patientName: str(formData.get("patientName")),
      phone: str(formData.get("phone")),
      doctorId,
      date,
      time,
      status: "SCHEDULED",
    },
  });
  revalidatePath("/appointments");
  redirect("/appointments?booked=1");
}

export async function cancelAppointment(formData: FormData) {
  await prisma.appointment.update({
    where: { id: num(formData.get("id")) },
    data: { status: "CANCELLED" },
  });
  revalidatePath("/appointments");
}

// ---------- Doctor ----------
export async function saveConsultation(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { labOrders: true },
  });
  if (!visit) throw new Error("Visit not found");

  await prisma.visit.update({
    where: { id: visitId },
    data: {
      symptoms: str(formData.get("symptoms")),
      diagnosis: str(formData.get("diagnosis")),
      bp: str(formData.get("bp")),
      hr: str(formData.get("hr")),
      temp: str(formData.get("temp")),
      spo2: str(formData.get("spo2")),
      status: visit.labOrders.length > 0 ? "LAB" : "BILLING",
    },
  });

  // Prescription items: indexed fields medicineId1/qty1, medicineId2/qty2, medicineId3/qty3
  for (let i = 1; i <= 3; i++) {
    const medId = parseInt(String(formData.get(`medicineId${i}`) ?? ""), 10);
    if (!medId) continue;
    const qty = parseInt(String(formData.get(`qty${i}`) ?? "1"), 10) || 1;
    const med = await prisma.medicine.findUnique({ where: { id: medId } });
    if (!med) continue;
    await prisma.prescriptionItem.create({
      data: {
        visitId,
        medicineId: med.id,
        qty,
        price: med.price,
        dosage: str(formData.get("dosage")) || "1 tablet, 3 times a day",
      },
    });
  }

  // Lab tests: labTestIds[] repeated
  const labIds = formData.getAll("labTestId").map((v) => parseInt(String(v), 10)).filter(Boolean);
  for (const labTestId of labIds) {
    const test = await prisma.labTest.findUnique({ where: { id: labTestId } });
    if (!test) continue;
    await prisma.labOrder.create({
      data: { visitId, labTestId: test.id, price: test.price, status: "PENDING" },
    });
  }

  const updated = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { labOrders: true },
  });
  const nextStatus = updated && updated.labOrders.length > 0 ? "LAB" : "BILLING";
  await prisma.visit.update({ where: { id: visitId }, data: { status: nextStatus } });

  revalidatePath("/doctor");
  revalidatePath("/lab");
  revalidatePath("/billing");
  redirect(nextStatus === "LAB" ? "/lab" : "/billing");
}

export async function moveVisitToBilling(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  await prisma.visit.update({ where: { id: visitId }, data: { status: "BILLING" } });
  revalidatePath("/doctor");
  revalidatePath("/billing");
}

// ---------- Laboratory ----------
export async function saveLabResult(formData: FormData) {
  const orderId = num(formData.get("orderId"));
  const order = await prisma.labOrder.update({
    where: { id: orderId },
    data: { result: str(formData.get("result")), status: "COMPLETED" },
  });
  const remaining = await prisma.labOrder.count({
    where: { visitId: order.visitId, status: "PENDING" },
  });
  if (remaining === 0) {
    await prisma.visit.update({ where: { id: order.visitId }, data: { status: "BILLING" } });
  }
  revalidatePath("/lab");
  revalidatePath("/billing");
}

// ---------- Billing ----------
export async function createBill(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { prescriptions: true, labOrders: true },
  });
  if (!visit) throw new Error("Visit not found");
  const labTotal = visit.labOrders.reduce((s, o) => s + o.price, 0);
  const medTotal = visit.prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
  const discount = num(formData.get("discount"));
  const total = Math.max(0, visit.registrationFee + visit.consultationFee + labTotal + medTotal - discount);
  const bill = await prisma.bill.upsert({
    where: { visitId },
    create: {
      visitId,
      discount,
      paymentMethod: str(formData.get("paymentMethod")) || "Cash",
      total,
      paid: false,
    },
    update: { discount, paymentMethod: str(formData.get("paymentMethod")) || "Cash", total },
  });
  revalidatePath("/billing");
  redirect(`/billing/${bill.id}`);
}

export async function takePayment(formData: FormData) {
  const billId = num(formData.get("billId"));
  const bill = await prisma.bill.update({ where: { id: billId }, data: { paid: true } });
  await prisma.visit.update({ where: { id: bill.visitId }, data: { status: "PHARMACY" } });
  revalidatePath("/billing");
  revalidatePath("/pharmacy");
  redirect("/pharmacy");
}

// ---------- Pharmacy ----------
export async function dispenseMedicines(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({
    where: { id: visitId },
    include: { prescriptions: true },
  });
  if (!visit) throw new Error("Visit not found");
  for (const item of visit.prescriptions) {
    const med = await prisma.medicine.findUnique({ where: { id: item.medicineId } });
    if (!med) continue;
    await prisma.medicine.update({
      where: { id: med.id },
      data: { stock: Math.max(0, med.stock - item.qty) },
    });
    await prisma.prescriptionItem.update({ where: { id: item.id }, data: { dispensed: true } });
  }
  await prisma.visit.update({ where: { id: visitId }, data: { status: "COMPLETED" } });
  revalidatePath("/pharmacy");
  redirect("/");
}

// ---------- Setup ----------
export async function addDoctor(formData: FormData) {
  await prisma.doctor.create({
    data: {
      name: str(formData.get("name")),
      department: str(formData.get("department")),
      fee: num(formData.get("fee"), 500),
    },
  });
  revalidatePath("/setup");
}

export async function addLabTest(formData: FormData) {
  await prisma.labTest.create({
    data: {
      name: str(formData.get("name")),
      price: num(formData.get("price")),
      normalRange: str(formData.get("normalRange")),
    },
  });
  revalidatePath("/setup");
}

export async function addMedicine(formData: FormData) {
  await prisma.medicine.create({
    data: {
      brandName: str(formData.get("brandName")),
      generic: str(formData.get("generic")),
      strength: str(formData.get("strength")),
      category: str(formData.get("category")) || "General",
      dosageForm: str(formData.get("dosageForm")) || "Tablet",
      manufacturer: str(formData.get("manufacturer")),
      expiry: str(formData.get("expiry")),
      stock: num(formData.get("stock")),
      price: num(formData.get("price")),
    },
  });
  revalidatePath("/setup");
  revalidatePath("/pharmacy");
}

export async function updateMedicineStock(formData: FormData) {
  await prisma.medicine.update({
    where: { id: num(formData.get("id")) },
    data: { stock: num(formData.get("stock")) },
  });
  revalidatePath("/pharmacy");
  revalidatePath("/setup");
}
