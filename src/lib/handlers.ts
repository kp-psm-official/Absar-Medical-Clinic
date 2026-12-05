// Business logic for every AMC workflow form. These are plain
// functions (NOT Next.js server actions): the JSON API routes in
// src/app/api/* call them, check the staff session first, and then
// redirect the browser to the returned URL. Server actions failed
// live on Vercel with HTTP 500 "Connection closed"; the same work
// through a JSON route (like /api/login, which already worked) does
// not hit that failure.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { DEPARTMENTS, getDepartmentStatus, getDepartmentStatuses, isBookable } from "./departments";
import { hashPassword, usernameFromName } from "./auth";
import { getStaffSession } from "./session";
import { todayStr } from "./utils";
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
function calcBillTotal(visit: { registrationFee: number; consultationFee: number }, prescriptions: { price: number; qty: number }[], labOrders: { price: number }[], discount: number) {
  const labTotal = labOrders.reduce((s, o) => s + o.price, 0);
  const medTotal = prescriptions.reduce((s, p) => s + p.price * p.qty, 0);
  return Math.max(0, visit.registrationFee + visit.consultationFee + labTotal + medTotal - discount);
}
async function recalcBill(visitId: number) {
  const visit = await prisma.visit.findUnique({ where: { id: visitId }, include: { prescriptions: true, labOrders: true, bill: true } });
  if (!visit || !visit.bill) return;
  const total = calcBillTotal(visit, visit.prescriptions, visit.labOrders, visit.bill.discount);
  await prisma.bill.update({ where: { id: visit.bill.id }, data: { total } });
}

// ---------- Reception ----------
export async function registerPatient(formData: FormData) {
  // Duplicate guard: same CNIC or same phone must not register twice.
  const cnic = str(formData.get("cnic"));
  const phone = str(formData.get("phone"));
  if (cnic || phone) {
    const dup = await prisma.patient.findFirst({
      where: { OR: [...(cnic ? [{ cnic }] : []), ...(phone ? [{ phone }] : [])] },
    });
    if (dup) return { redirect: `/reception?duplicate=1&patient=${dup.id}` };
  }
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
  return { redirect: `/reception?patient=${patient.id}` };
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
    await prisma.appointment.update({ where: { id: appointmentId }, data: { status: "CHECKED_IN" } });
  }
  revalidatePath("/reception");
  revalidatePath("/doctor");
  return { redirect: "/doctor" };
  void visit;
}

// ---------- Appointments ----------
export async function bookAppointment(formData: FormData) {
  const patientName = str(formData.get("patientName"));
  const phone = str(formData.get("phone"));
  const doctorId = num(formData.get("doctorId"));
  const date = str(formData.get("date"));
  const time = str(formData.get("time"));
  if (!patientName || !phone || !doctorId || !date || !time) {
    return { redirect: "/appointments?error=missing-fields" };
  }
  if (date < todayStr()) {
    return { redirect: "/appointments?error=past-date" };
  }

  // Server-side guard: refuse a booking when the chosen doctor's
  // department is not ACTIVE (COMING_SOON or TEMPORARILY_UNAVAILABLE
  // in ClinicSetting "departmentStatus").
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor || !doctor.active) return { redirect: "/appointments?error=unavailable" };
  const settings = await prisma.clinicSetting.findMany();
  if (!isBookable(getDepartmentStatus(doctor.department, getDepartmentStatuses(settings)))) {
    return { redirect: "/appointments?error=unavailable" };
  }
  const existing = await prisma.appointment.findFirst({ where: { doctorId, date, time, status: "SCHEDULED" } });
  if (existing) return { redirect: "/appointments?error=slot-taken" };

  const created = await prisma.appointment.create({
    data: { patientName, phone, doctorId, date, time, status: "SCHEDULED" },
  });
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: `/appointments?booked=1&ref=${created.id}` };
}

export async function cancelAppointment(formData: FormData): Promise<HandlerResult> {
  const id = num(formData.get("id"));
  if (!id) return { redirect: "/appointments?error=cancel-mismatch" };

  const session = getStaffSession();
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt || appt.status !== "SCHEDULED") return { redirect: "/appointments?error=cancel-mismatch" };

  // Public visitors must prove they own the booking by matching phone digits.
  if (!session) {
    const phoneDigits = str(formData.get("phone")).replace(/[^0-9]/g, "");
    const storedDigits = appt.phone.replace(/[^0-9]/g, "");
    if (!phoneDigits || phoneDigits !== storedDigits) {
      return { redirect: "/appointments?error=cancel-mismatch" };
    }
  }

  await prisma.appointment.update({ where: { id }, data: { status: "CANCELLED" } });
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: session ? "/reception" : "/appointments?cancelled=1" };
}

export async function rescheduleAppointment(formData: FormData): Promise<HandlerResult> {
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
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  return { redirect: "/reception?rescheduled=1" };
}

// ---------- Doctor ----------
export async function saveConsultation(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({ where: { id: visitId }, include: { labOrders: true } });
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
      concessionAdvice: num(formData.get("concessionAdvice")),
      concessionNote: str(formData.get("concessionNote")),
      status: visit.labOrders.length > 0 ? "LAB" : "BILLING",
    },
  });
  // Prescription: up to 5 rows. unit BOX = whole box/pack at pack price,
  // TABLET = loose tablets at pack price / tabletsPerPack.
  for (let i = 1; i <= 5; i++) {
    const medId = parseInt(String(formData.get(`medicineId${i}`) ?? ""), 10);
    if (!medId) continue;
    const qty = parseInt(String(formData.get(`qty${i}`) ?? "1"), 10) || 1;
    const unit = str(formData.get(`unit${i}`)) === "BOX" ? "BOX" : "TABLET";
    const med = await prisma.medicine.findUnique({ where: { id: medId } });
    if (!med) continue;
    const unitPrice = unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
    await prisma.prescriptionItem.create({
      data: { visitId, medicineId: med.id, qty, unit, price: unitPrice, dosage: str(formData.get(`dosage${i}`)) || str(formData.get("dosage")) || "1 tablet, 3 times a day", duration: str(formData.get(`duration${i}`)) || "" },
    });
  }
  const labIds = formData.getAll("labTestId").map((v) => parseInt(String(v), 10)).filter(Boolean);
  for (const labTestId of labIds) {
    const test = await prisma.labTest.findUnique({ where: { id: labTestId } });
    if (!test) continue;
    const order = await prisma.labOrder.create({ data: { visitId, labTestId: test.id, price: test.price, status: "PENDING" } });
    // Blank per-parameter rows (Pakistani standard report): lab staff
    // enters the actual result for each parameter.
    const params = paramsForTest(test.name);
    if (params.length > 0) {
      await prisma.labOrderResult.createMany({
        data: params.map((prm) => ({ labOrderId: order.id, parameter: prm.name, unit: prm.unit, normalRange: prm.range, result: "" })),
      });
    }
  }
  const updated = await prisma.visit.findUnique({ where: { id: visitId }, include: { labOrders: true } });
  const nextStatus = updated && updated.labOrders.length > 0 ? "LAB" : "BILLING";
  await prisma.visit.update({ where: { id: visitId }, data: { status: nextStatus } });
  revalidatePath("/doctor");
  revalidatePath("/lab");
  revalidatePath("/billing");
  return { redirect: nextStatus === "LAB" ? "/lab" : "/billing" };
}

export async function moveVisitToBilling(formData: FormData): Promise<HandlerResult> {
  await prisma.visit.update({ where: { id: num(formData.get("visitId")) }, data: { status: "BILLING" } });
  revalidatePath("/doctor");
  revalidatePath("/billing");
  return { redirect: "/billing" };
}

// ---------- Laboratory ----------
export async function saveLabResult(formData: FormData): Promise<HandlerResult> {
  const orderId = num(formData.get("orderId"));
  // Per-parameter results (Pakistani standard lab report): one value
  // per parameter, each blank until lab staff enters it.
  const params = await prisma.labOrderResult.findMany({ where: { labOrderId: orderId } });
  for (const prm of params) {
    const v = str(formData.get(`param_${prm.id}`));
    if (v !== "") await prisma.labOrderResult.update({ where: { id: prm.id }, data: { result: v } });
  }
  const order = await prisma.labOrder.update({ where: { id: orderId }, data: { result: str(formData.get("result")), status: "COMPLETED" } });
  const remaining = await prisma.labOrder.count({ where: { visitId: order.visitId, status: "PENDING" } });
  if (remaining === 0) await prisma.visit.update({ where: { id: order.visitId }, data: { status: "BILLING" } });
  revalidatePath("/lab");
  revalidatePath("/billing");
  return { redirect: "/lab" };
}

// Direct lab test without a doctor: patient initial data + tests.
export async function directLabSale(formData: FormData) {
  const patient = await findOrCreatePatient(formData);
  const labIds = formData.getAll("labTestId").map((v) => parseInt(String(v), 10)).filter(Boolean);
  const items: { name: string; qty: number; unit: string; price: number; result: string; params?: { name: string; unit: string; range: string; result: string }[] }[] = [];
  let total = 0;
  for (const id of labIds) {
    const t = await prisma.labTest.findUnique({ where: { id } });
    if (!t) continue;
    const params = paramsForTest(t.name).map((prm) => ({ name: prm.name, unit: prm.unit, range: prm.range, result: "" }));
    items.push({ name: t.name, qty: 1, unit: "TEST", price: t.price, result: "", params: params.length > 0 ? params : undefined });
    total += t.price;
  }
  if (items.length === 0) return { redirect: "/lab?error=no-test" };
  const sale = await prisma.directSale.create({ data: { patientId: patient.id, kind: "LAB", items: JSON.stringify(items), total, paid: false, paymentMethod: str(formData.get("paymentMethod")) || "Cash" } });
  revalidatePath("/lab");
  return { redirect: `/direct/${sale.id}` };
}

export async function saveDirectLabResult(formData: FormData): Promise<HandlerResult> {
  const saleId = num(formData.get("saleId"));
  const sale = await prisma.directSale.findUnique({ where: { id: saleId } });
  if (!sale) return { redirect: "/lab" };
  const items = JSON.parse(sale.items || "[]") as { name: string; qty: number; unit: string; price: number; result: string; params?: { name: string; unit: string; range: string; result: string }[] }[];
  const idx = num(formData.get("index"));
  if (items[idx]) {
    items[idx].result = str(formData.get("result"));
    // Per-parameter results for multi-parameter tests (e.g. CBC).
    const params = items[idx].params || [];
    params.forEach((prm, j) => {
      const v = str(formData.get(`param_${idx}_${j}`));
      if (v !== "") prm.result = v;
    });
    // If every parameter has a value, show it as the item result too.
    if (params.length > 0 && params.every((prm) => prm.result)) {
      items[idx].result = params.map((prm) => `${prm.name}: ${prm.result}`).join("; ");
    }
  }
  await prisma.directSale.update({ where: { id: saleId }, data: { items: JSON.stringify(items) } });
  revalidatePath("/lab");
  revalidatePath(`/direct/${saleId}`);
  return { redirect: "/lab" };
}

// ---------- Billing ----------
export async function createBill(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({ where: { id: visitId }, include: { prescriptions: true, labOrders: true } });
  if (!visit) throw new Error("Visit not found");
  const discount = num(formData.get("discount")) || visit.concessionAdvice || 0;
  const total = calcBillTotal(visit, visit.prescriptions, visit.labOrders, discount);
  const bill = await prisma.bill.upsert({
    where: { visitId },
    create: { visitId, discount, paymentMethod: str(formData.get("paymentMethod")) || "Cash", total, paid: false },
    update: { discount, paymentMethod: str(formData.get("paymentMethod")) || "Cash", total },
  });
  revalidatePath("/billing");
  return { redirect: `/billing/${bill.id}` };
}

export async function takePayment(formData: FormData) {
  const billId = num(formData.get("billId"));
  const bill = await prisma.bill.update({ where: { id: billId }, data: { paid: true } });
  await prisma.visit.update({ where: { id: bill.visitId }, data: { status: "PHARMACY" } });
  revalidatePath("/billing");
  revalidatePath("/pharmacy");
  return { redirect: "/pharmacy" };
}

// Edit a bill: remove a medicine or a test the patient does not want,
// change discount, recalculate and reprint. Works for paid and unpaid bills.
export async function removePrescriptionItem(formData: FormData) {
  const id = num(formData.get("itemId"));
  const item = await prisma.prescriptionItem.findUnique({ where: { id } });
  if (item) {
    await prisma.prescriptionItem.delete({ where: { id } });
    await recalcBill(item.visitId);
  }
  revalidatePath("/billing");
  return { redirect: `/billing/${num(formData.get("billId"))}` };
}
export async function removeLabOrder(formData: FormData) {
  const id = num(formData.get("orderId"));
  const order = await prisma.labOrder.findUnique({ where: { id } });
  if (order) {
    await prisma.labOrder.delete({ where: { id } });
    await recalcBill(order.visitId);
  }
  revalidatePath("/billing");
  return { redirect: `/billing/${num(formData.get("billId"))}` };
}
export async function updateBillDiscount(formData: FormData) {
  const billId = num(formData.get("billId"));
  const bill = await prisma.bill.findUnique({ where: { id: billId } });
  if (!bill) return { redirect: "/billing" };
  const discount = num(formData.get("discount"));
  await prisma.bill.update({ where: { id: billId }, data: { discount } });
  await recalcBill(bill.visitId);
  revalidatePath("/billing");
  return { redirect: `/billing/${billId}` };
}
// Doctor adds a medicine to an already-billed (paid or unpaid) visit.
export async function addMedicineToVisit(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const medId = num(formData.get("medicineId"));
  const qty = num(formData.get("qty"), 1) || 1;
  const unit = str(formData.get("unit")) === "BOX" ? "BOX" : "TABLET";
  const med = await prisma.medicine.findUnique({ where: { id: medId } });
  if (!med) return { redirect: "/billing" };
  const unitPrice = unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
  await prisma.prescriptionItem.create({ data: { visitId, medicineId: med.id, qty, unit, price: unitPrice, dosage: str(formData.get("dosage")), duration: str(formData.get("duration")) } });
  await recalcBill(visitId);
  const bill = await prisma.bill.findUnique({ where: { visitId } });
  revalidatePath("/billing");
  return { redirect: bill ? `/billing/${bill.id}` : "/billing" };
}

// ---------- Pharmacy ----------
export async function dispenseMedicines(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const visit = await prisma.visit.findUnique({ where: { id: visitId }, include: { prescriptions: true } });
  if (!visit) throw new Error("Visit not found");
  for (const item of visit.prescriptions) {
    const med = await prisma.medicine.findUnique({ where: { id: item.medicineId } });
    if (!med) continue;
    // BOX dispenses a whole pack: deduct tabletsPerPack per box.
    const deduct = item.unit === "BOX" ? item.qty * Math.max(1, med.tabletsPerPack) : item.qty;
    await prisma.medicine.update({ where: { id: med.id }, data: { stock: Math.max(0, med.stock - deduct) } });
    await prisma.prescriptionItem.update({ where: { id: item.id }, data: { dispensed: true } });
  }
  await prisma.visit.update({ where: { id: visitId }, data: { status: "COMPLETED" } });
  revalidatePath("/pharmacy");
  return { redirect: "/" };
}

async function findOrCreatePatient(formData: FormData) {
  const phone = str(formData.get("phone"));
  const cnic = str(formData.get("cnic"));
  const existing = cnic
    ? await prisma.patient.findFirst({ where: { cnic } })
    : await prisma.patient.findFirst({ where: { name: str(formData.get("name")), phone } });
  if (existing) return existing;
  return prisma.patient.create({
    data: { name: str(formData.get("name")), fatherName: str(formData.get("fatherName")), cnic, phone, address: str(formData.get("address")), age: num(formData.get("age")), gender: str(formData.get("gender")) || "Male" },
  });
}

// Direct pharmacy sale without a doctor: patient initial data + medicines.
export async function directPharmacySale(formData: FormData) {
  const patient = await findOrCreatePatient(formData);
  const items: { name: string; qty: number; unit: string; price: number; result: string }[] = [];
  let total = 0;
  for (let i = 1; i <= 5; i++) {
    const medId = parseInt(String(formData.get(`medicineId${i}`) ?? ""), 10);
    if (!medId) continue;
    const qty = parseInt(String(formData.get(`qty${i}`) ?? "1"), 10) || 1;
    const unit = str(formData.get(`unit${i}`)) === "BOX" ? "BOX" : "TABLET";
    const med = await prisma.medicine.findUnique({ where: { id: medId } });
    if (!med) continue;
    const unitPrice = unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
    items.push({ name: `${med.brandName} (${med.generic} ${med.strength})`, qty, unit, price: unitPrice, result: "" });
    total += unitPrice * qty;
    const deduct = unit === "BOX" ? qty * Math.max(1, med.tabletsPerPack) : qty;
    await prisma.medicine.update({ where: { id: med.id }, data: { stock: Math.max(0, med.stock - deduct) } });
  }
  if (items.length === 0) return { redirect: "/pharmacy?error=no-medicine" };
  const sale = await prisma.directSale.create({ data: { patientId: patient.id, kind: "PHARMACY", items: JSON.stringify(items), total, paid: true, paymentMethod: str(formData.get("paymentMethod")) || "Cash" } });
  revalidatePath("/pharmacy");
  return { redirect: `/direct/${sale.id}` };
}

export async function markDirectSalePaid(formData: FormData): Promise<HandlerResult> {
  await prisma.directSale.update({ where: { id: num(formData.get("saleId")) }, data: { paid: true } });
  revalidatePath("/lab");
  revalidatePath("/pharmacy");
  return { redirect: "/lab" };
}

// ---------- Staff login ----------
// Sign-in is handled by the JSON route at /api/login (see
// src/app/api/login/route.ts), not by a server action.
export async function logoutStaff(): Promise<HandlerResult> {
  cookies().delete("amc-staff");
  return { redirect: "/" };
}
export async function addStaff(formData: FormData) {
  const name = str(formData.get("name"));
  const username = str(formData.get("username")).trim().toLowerCase() || usernameFromName(name);
  const password = str(formData.get("password"));
  await prisma.staff.create({
    data: { name, username, passwordHash: password ? hashPassword(password) : "", role: str(formData.get("role")) || "OTHER", department: str(formData.get("department")), about: str(formData.get("about")), photoUrl: str(formData.get("photoUrl")), phone: str(formData.get("phone")), showOnHome: formData.get("showOnHome") === "on", canReceptionBilling: formData.get("canReceptionBilling") === "on" },
  });
  revalidatePath("/admin");
  revalidatePath("/staff-login");
  return { redirect: "/admin" };
}
export async function updateStaff(formData: FormData) {
  const password = str(formData.get("password"));
  const username = str(formData.get("username")).trim().toLowerCase();
  const id = num(formData.get("id"));
  // Never strip the last admin of the ADMIN role or deactivate it.
  const target = await prisma.staff.findUnique({ where: { id } });
  if (target?.role === "ADMIN" && (str(formData.get("role")) !== "ADMIN" || formData.get("active") !== "on")) {
    const adminCount = await prisma.staff.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) return { redirect: "/admin?error=last-admin" };
  }
  const newPhotoUrl = str(formData.get("photoUrl"));
  await prisma.staff.update({
    where: { id },
    data: { name: str(formData.get("name")), username: username || undefined, passwordHash: password ? hashPassword(password) : undefined, role: str(formData.get("role")), department: str(formData.get("department")), about: str(formData.get("about")), photoUrl: newPhotoUrl, phone: str(formData.get("phone")), showOnHome: formData.get("showOnHome") === "on", canReceptionBilling: formData.get("canReceptionBilling") === "on", active: formData.get("active") === "on" },
  });
  // Replaced photo: delete the old one from B2 storage (best effort).
  if (target?.photoUrl && target.photoUrl !== newPhotoUrl) await deleteFromB2(target.photoUrl);
  revalidatePath("/admin");
  return { redirect: "/admin" };
}
export async function deleteStaff(formData: FormData) {
  const id = num(formData.get("id"));
  // Never delete the last admin account — the clinic would have no
  // admin left to manage the website. Admin must add another admin first.
  const target = await prisma.staff.findUnique({ where: { id } });
  if (target?.role === "ADMIN") {
    const adminCount = await prisma.staff.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) return { redirect: "/admin?error=last-admin" };
  }
  await prisma.staff.delete({ where: { id } });
  if (target?.photoUrl) await deleteFromB2(target.photoUrl);
  revalidatePath("/admin");
  return { redirect: "/admin" };
}

// ---------- Admin / Setup ----------
// Exactly 2 main doctors: a third cannot be marked main until Admin
// unmarks one. Returns the admin page with an error flag instead of
// throwing, so the message is visible on the form.
async function assertMainDoctorSlots(idToExclude?: number) {
  const count = await prisma.doctor.count({ where: { mainDoctor: true, ...(idToExclude ? { id: { not: idToExclude } } : {}) } });
  return count < 2;
}

export async function addDoctor(formData: FormData) {
  const wantMain = formData.get("mainDoctor") === "on";
  if (wantMain && !(await assertMainDoctorSlots())) {
    return { redirect: "/admin?error=main-doctors" };
  }
  const doctor = await prisma.doctor.create({ data: { name: str(formData.get("name")), department: str(formData.get("department")), fee: num(formData.get("fee"), 500), qualification: str(formData.get("qualification")), about: str(formData.get("about")), photoUrl: str(formData.get("photoUrl")), showOnHome: formData.get("showOnHome") === "on", mainDoctor: wantMain } });
  const loginError = await syncDoctorLogin(doctor, str(formData.get("loginUsername")), str(formData.get("loginPassword")));
  if (loginError) return { redirect: loginError };
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin" };
}
export async function updateDoctor(formData: FormData) {
  const id = num(formData.get("id"));
  const wantMain = formData.get("mainDoctor") === "on";
  if (wantMain && !(await assertMainDoctorSlots(id))) {
    return { redirect: "/admin?error=main-doctors" };
  }
  const old = await prisma.doctor.findUnique({ where: { id } });
  const newPhotoUrl = str(formData.get("photoUrl"));
  const doctor = await prisma.doctor.update({ where: { id }, data: { name: str(formData.get("name")), department: str(formData.get("department")), fee: num(formData.get("fee"), 500), qualification: str(formData.get("qualification")), about: str(formData.get("about")), photoUrl: newPhotoUrl, showOnHome: formData.get("showOnHome") === "on", mainDoctor: wantMain, active: formData.get("active") === "on" } });
  const loginError = await syncDoctorLogin(doctor, str(formData.get("loginUsername")), str(formData.get("loginPassword")));
  if (loginError) return { redirect: loginError };
  // Replaced photo: delete the old one from B2 storage (best effort).
  if (old?.photoUrl && old.photoUrl !== newPhotoUrl) await deleteFromB2(old.photoUrl);
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin" };
}
export async function deleteDoctor(formData: FormData) {
  const id = num(formData.get("id"));
  const old = await prisma.doctor.findUnique({ where: { id } });
  // Removing the doctor also removes their own login account.
  await prisma.staff.deleteMany({ where: { doctorId: id } });
  await prisma.doctor.delete({ where: { id } });
  if (old?.photoUrl) await deleteFromB2(old.photoUrl);
  revalidatePath("/admin");
  return { redirect: "/admin" };
}

// ---------- Doctor login accounts ----------
// A doctor signs in at Staff Login with their own username + password,
// through a Staff account (role DOCTOR) linked to their Doctor record
// (Staff.doctorId). Admin sets the username/password in the Admin portal,
// on the Add Doctor form or on the doctor's edit row in the Doctors list.
// Passwords are stored only as a scrypt hash (hashPassword); a blank
// password field keeps the existing password. No login account is ever
// created automatically — Admin sets the username and password, so no
// default or invented password exists anywhere. Returns an error
// redirect path when the username is taken by someone else, or when a
// new login has a username but no password; otherwise null.
async function syncDoctorLogin(
  doctor: { id: number; name: string; department: string },
  usernameRaw: string,
  passwordRaw: string
): Promise<string | null> {
  const username = usernameRaw.trim().toLowerCase();
  const password = passwordRaw;
  const linked = await prisma.staff.findFirst({ where: { doctorId: doctor.id } });
  if (!linked && !username) return null; // no login set for this doctor
  if (!linked && username && !password) return "/admin?error=login-password";
  if (username) {
    const taken = await prisma.staff.findFirst({
      where: { username, ...(linked ? { id: { not: linked.id } } : {}) },
    });
    if (taken) return "/admin?error=login-username";
  }
  if (linked) {
    // Keep the linked account's name/department in step with the doctor.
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
export async function addLabTest(formData: FormData) {
  await prisma.labTest.create({ data: { name: str(formData.get("name")), category: str(formData.get("category")) || "Blood", price: num(formData.get("price")), normalRange: str(formData.get("normalRange")) } });
  revalidatePath("/setup");
  revalidatePath("/admin");
  return { redirect: "/admin" };
}
export async function updateLabTest(formData: FormData) {
  await prisma.labTest.update({ where: { id: num(formData.get("id")) }, data: { name: str(formData.get("name")), category: str(formData.get("category")) || "Blood", price: num(formData.get("price")), normalRange: str(formData.get("normalRange")) } });
  revalidatePath("/admin");
  return { redirect: "/admin" };
}
export async function deleteLabTest(formData: FormData) {
  await prisma.labTest.delete({ where: { id: num(formData.get("id")) } });
  revalidatePath("/admin");
  return { redirect: "/admin" };
}
export async function addMedicine(formData: FormData) {
  await prisma.medicine.create({
    data: { brandName: str(formData.get("brandName")), generic: str(formData.get("generic")), strength: str(formData.get("strength")), category: str(formData.get("category")) || "General", dosageForm: str(formData.get("dosageForm")) || "Tablet", manufacturer: str(formData.get("manufacturer")), expiry: str(formData.get("expiry")), stock: num(formData.get("stock")), price: num(formData.get("price")), packSize: str(formData.get("packSize")) || "10 tablets", tabletsPerPack: num(formData.get("tabletsPerPack"), 10) || 10 },
  });
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
  return { redirect: "/admin" };
}
export async function updateMedicine(formData: FormData) {
  await prisma.medicine.update({
    where: { id: num(formData.get("id")) },
    data: { brandName: str(formData.get("brandName")), generic: str(formData.get("generic")), strength: str(formData.get("strength")), category: str(formData.get("category")) || "General", dosageForm: str(formData.get("dosageForm")) || "Tablet", manufacturer: str(formData.get("manufacturer")), expiry: str(formData.get("expiry")), stock: num(formData.get("stock")), price: num(formData.get("price")), packSize: str(formData.get("packSize")) || "10 tablets", tabletsPerPack: num(formData.get("tabletsPerPack"), 10) || 10 },
  });
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
  return { redirect: "/admin" };
}
export async function deleteMedicine(formData: FormData) {
  await prisma.medicine.delete({ where: { id: num(formData.get("id")) } });
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
  return { redirect: "/admin" };
}
export async function updateMedicineStock(formData: FormData) {
  await prisma.medicine.update({ where: { id: num(formData.get("id")) }, data: { stock: num(formData.get("stock")) } });
  revalidatePath("/pharmacy");
  revalidatePath("/setup");
  return { redirect: "/pharmacy" };
}
// Clear ALL patients and doctors so the live clinic starts clean
// (used once, after testing is verified). Deletes visits first
// (which cascades to prescriptions, lab orders + results and bills),
// then direct sales, appointments, patients and doctors. Does NOT
// touch the medicine catalogue, lab tests or lab test parameters,
// and does NOT touch staff accounts (Admin login still works).
// Sets doctors_seeded so a later redeploy never re-adds the seeded
// doctors. Requires the confirm checkbox, Admin only.
export async function clearClinicData(formData: FormData): Promise<HandlerResult> {
  if (formData.get("confirm") !== "on") return { redirect: "/admin?error=confirm" };
  await prisma.$transaction([
    prisma.visit.deleteMany({}),
    prisma.directSale.deleteMany({}),
    prisma.appointment.deleteMany({}),
    prisma.patient.deleteMany({}),
    prisma.doctor.deleteMany({}),
  ]);
  await prisma.clinicSetting.upsert({ where: { key: "doctors_seeded" }, update: { value: "1" }, create: { key: "doctors_seeded", value: "1" } });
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

// ---------- Admin / homepage photo upload ----------
// Upload a homepage hospital photo from the Admin's PC. The image is
// uploaded to Backblaze B2 photo storage (see src/lib/b2.ts) and only
// its B2 URL is saved in ClinicSetting "homepagePhotoUrl" — no
// image data is stored in the database, so the database stays light.
// Visitors see it through /api/photo (the bucket is Private).
// Uploading REPLACES the old photo: the old B2 object is deleted and
// the old setting value is overwritten. Images only, max 2 MB.
// Admin-only (enforced by the API route). If B2 is not set up yet
// (no B2 keys in Vercel), the upload is refused with a clear message
// instead of falling back to a database data URL.
export async function uploadHomepagePhoto(formData: FormData) {
  const file = formData.get("photo");
  if (!file || typeof file === "string" || file.size === 0) {
    return { redirect: "/admin?error=photo" };
  }
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return { redirect: "/admin?error=photo" };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { redirect: "/admin?error=photo-large" };
  }
  if (!isB2Configured()) {
    return { redirect: "/admin?error=b2-not-configured" };
  }
  const buf = Buffer.from(await file.arrayBuffer());
  let url: string;
  try {
    // uploadToB2 also refuses SVG (only JPG/PNG/WebP/GIF are stored).
    url = await uploadToB2(buf, file.type, "homepage");
  } catch (e) {
    console.error("Homepage photo B2 upload failed:", e);
    return { redirect: "/admin?error=b2-upload-failed" };
  }
  const old = await prisma.clinicSetting.findUnique({ where: { key: "homepagePhotoUrl" } });
  await prisma.clinicSetting.upsert({
    where: { key: "homepagePhotoUrl" },
    update: { value: url },
    create: { key: "homepagePhotoUrl", value: url },
  });
  if (old?.value && old.value !== url) await deleteFromB2(old.value);
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin?photo=uploaded" };
}

// Move the current homepage photo out of the database and into B2.
// Used once, after B2 is set up, when the stored homepagePhotoUrl is
// still a data URL (image data saved in the database before B2).
// The data URL is decoded, uploaded to B2, and the setting is replaced
// with the B2 URL — after this, no image data remains in the DB.
// Visitors see the photo through /api/photo (the bucket is Private).
export async function migrateHomepagePhotoToB2() {
  if (!isB2Configured()) {
    return { redirect: "/admin?error=b2-not-configured" };
  }
  const row = await prisma.clinicSetting.findUnique({ where: { key: "homepagePhotoUrl" } });
  const value = row?.value || "";
  if (!value) return { redirect: "/admin?error=photo" };
  if (!value.startsWith("data:")) return { redirect: "/admin?photo=migrated" };
  const m = value.match(/^data:(image\/[a-z0-9.+-]+);base64,(.*)$/i);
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
  revalidatePath("/admin");
  revalidatePath("/");
  return { redirect: "/admin?photo=migrated" };
}

export async function updateSettings(formData: FormData) {
  const photoUrl = str(formData.get("homepagePhotoUrl"));
  // Photos no longer go in the database as data URLs: they are stored
  // in Backblaze B2. Refuse a pasted data URL and point Admin to the
  // PC upload instead.
  if (photoUrl.startsWith("data:")) {
    return { redirect: "/admin?error=photo-data-url" };
  }
  const pairs: [string, string][] = [
    ["registrationFee", str(formData.get("registrationFee"))],
    ["clinicPhone", str(formData.get("clinicPhone"))],
    ["clinicAddress", str(formData.get("clinicAddress"))],
    ["clinicTimings", str(formData.get("clinicTimings"))],
    ["homepagePhotoUrl", photoUrl],
    // Department availability: Admin posts one select per department
    // (field "departmentStatus_<department name>"); they are stored as
    // a single JSON object in ClinicSetting "departmentStatus". A raw
    // JSON field named "departmentStatus" is also accepted if present.
    ["departmentStatus", departmentStatusJson(formData)],
    // Gynecology details for when the department opens (shown on the
    // website only once Gynecology becomes Active; no specialist is
    // shown until Admin adds one here).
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

// Build the "departmentStatus" JSON object from the Admin form's
// per-department selects, or validate a raw JSON field of the same
// name. Returns "" when the form carried no department status fields
// (e.g. the Fees form), so nothing is overwritten.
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
