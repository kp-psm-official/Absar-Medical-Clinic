"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { hashPassword, verifyPassword, usernameFromName } from "./auth";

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
    if (dup) redirect(`/reception?duplicate=1&patient=${dup.id}`);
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
    await prisma.appointment.update({ where: { id: appointmentId }, data: { status: "CHECKED_IN" } });
  }
  revalidatePath("/reception");
  revalidatePath("/doctor");
  redirect("/doctor");
  void visit;
}

// ---------- Appointments ----------
export async function bookAppointment(formData: FormData) {
  const doctorId = num(formData.get("doctorId"));
  const date = str(formData.get("date"));
  const time = str(formData.get("time"));
  const existing = await prisma.appointment.findFirst({ where: { doctorId, date, time, status: "SCHEDULED" } });
  if (existing) redirect("/appointments?error=slot-taken");
  await prisma.appointment.create({ data: { patientName: str(formData.get("patientName")), phone: str(formData.get("phone")), doctorId, date, time, status: "SCHEDULED" } });
  revalidatePath("/appointments");
  redirect("/appointments?booked=1");
}
export async function cancelAppointment(formData: FormData) {
  await prisma.appointment.update({ where: { id: num(formData.get("id")) }, data: { status: "CANCELLED" } });
  revalidatePath("/appointments");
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
    await prisma.labOrder.create({ data: { visitId, labTestId: test.id, price: test.price, status: "PENDING" } });
  }
  const updated = await prisma.visit.findUnique({ where: { id: visitId }, include: { labOrders: true } });
  const nextStatus = updated && updated.labOrders.length > 0 ? "LAB" : "BILLING";
  await prisma.visit.update({ where: { id: visitId }, data: { status: nextStatus } });
  revalidatePath("/doctor");
  revalidatePath("/lab");
  revalidatePath("/billing");
  redirect(nextStatus === "LAB" ? "/lab" : "/billing");
}

export async function moveVisitToBilling(formData: FormData) {
  await prisma.visit.update({ where: { id: num(formData.get("visitId")) }, data: { status: "BILLING" } });
  revalidatePath("/doctor");
  revalidatePath("/billing");
}

// ---------- Laboratory ----------
export async function saveLabResult(formData: FormData) {
  const orderId = num(formData.get("orderId"));
  const order = await prisma.labOrder.update({ where: { id: orderId }, data: { result: str(formData.get("result")), status: "COMPLETED" } });
  const remaining = await prisma.labOrder.count({ where: { visitId: order.visitId, status: "PENDING" } });
  if (remaining === 0) await prisma.visit.update({ where: { id: order.visitId }, data: { status: "BILLING" } });
  revalidatePath("/lab");
  revalidatePath("/billing");
}

// Direct lab test without a doctor: patient initial data + tests.
export async function directLabSale(formData: FormData) {
  const patient = await findOrCreatePatient(formData);
  const labIds = formData.getAll("labTestId").map((v) => parseInt(String(v), 10)).filter(Boolean);
  const items: { name: string; qty: number; unit: string; price: number; result: string }[] = [];
  let total = 0;
  for (const id of labIds) {
    const t = await prisma.labTest.findUnique({ where: { id } });
    if (!t) continue;
    items.push({ name: t.name, qty: 1, unit: "TEST", price: t.price, result: "" });
    total += t.price;
  }
  if (items.length === 0) redirect("/lab?error=no-test");
  const sale = await prisma.directSale.create({ data: { patientId: patient.id, kind: "LAB", items: JSON.stringify(items), total, paid: false, paymentMethod: str(formData.get("paymentMethod")) || "Cash" } });
  revalidatePath("/lab");
  redirect(`/direct/${sale.id}`);
}

export async function saveDirectLabResult(formData: FormData) {
  const saleId = num(formData.get("saleId"));
  const sale = await prisma.directSale.findUnique({ where: { id: saleId } });
  if (!sale) return;
  const items = JSON.parse(sale.items || "[]") as { name: string; qty: number; unit: string; price: number; result: string }[];
  const idx = num(formData.get("index"));
  if (items[idx]) items[idx].result = str(formData.get("result"));
  await prisma.directSale.update({ where: { id: saleId }, data: { items: JSON.stringify(items) } });
  revalidatePath("/lab");
  revalidatePath(`/direct/${saleId}`);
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
  redirect(`/billing/${num(formData.get("billId"))}`);
}
export async function removeLabOrder(formData: FormData) {
  const id = num(formData.get("orderId"));
  const order = await prisma.labOrder.findUnique({ where: { id } });
  if (order) {
    await prisma.labOrder.delete({ where: { id } });
    await recalcBill(order.visitId);
  }
  revalidatePath("/billing");
  redirect(`/billing/${num(formData.get("billId"))}`);
}
export async function updateBillDiscount(formData: FormData) {
  const billId = num(formData.get("billId"));
  const bill = await prisma.bill.findUnique({ where: { id: billId } });
  if (!bill) return;
  const discount = num(formData.get("discount"));
  await prisma.bill.update({ where: { id: billId }, data: { discount } });
  await recalcBill(bill.visitId);
  revalidatePath("/billing");
  redirect(`/billing/${billId}`);
}
// Doctor adds a medicine to an already-billed (paid or unpaid) visit.
export async function addMedicineToVisit(formData: FormData) {
  const visitId = num(formData.get("visitId"));
  const medId = num(formData.get("medicineId"));
  const qty = num(formData.get("qty"), 1) || 1;
  const unit = str(formData.get("unit")) === "BOX" ? "BOX" : "TABLET";
  const med = await prisma.medicine.findUnique({ where: { id: medId } });
  if (!med) return;
  const unitPrice = unit === "BOX" ? med.price : Math.max(1, Math.round(med.price / Math.max(1, med.tabletsPerPack)));
  await prisma.prescriptionItem.create({ data: { visitId, medicineId: med.id, qty, unit, price: unitPrice, dosage: str(formData.get("dosage")), duration: str(formData.get("duration")) } });
  await recalcBill(visitId);
  const bill = await prisma.bill.findUnique({ where: { visitId } });
  revalidatePath("/billing");
  redirect(bill ? `/billing/${bill.id}` : "/billing");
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
  redirect("/");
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
  if (items.length === 0) redirect("/pharmacy?error=no-medicine");
  const sale = await prisma.directSale.create({ data: { patientId: patient.id, kind: "PHARMACY", items: JSON.stringify(items), total, paid: true, paymentMethod: str(formData.get("paymentMethod")) || "Cash" } });
  revalidatePath("/pharmacy");
  redirect(`/direct/${sale.id}`);
}

export async function markDirectSalePaid(formData: FormData) {
  await prisma.directSale.update({ where: { id: num(formData.get("saleId")) }, data: { paid: true } });
  revalidatePath("/lab");
  revalidatePath("/pharmacy");
}

// ---------- Staff login ----------
export async function loginStaff(formData: FormData) {
  const username = str(formData.get("username")).trim().toLowerCase();
  const password = str(formData.get("password"));
  const staff = username
    ? await prisma.staff.findFirst({ where: { username } })
    : null;
  const byName = !staff && username
    ? await prisma.staff.findFirst({ where: { name: { equals: username, mode: "insensitive" } } })
    : null;
  const found = staff || byName;
  const ok = !!found && found.active && found.passwordHash
    ? verifyPassword(password, found.passwordHash)
    : false;
  if (!found || !ok) redirect("/staff-login?error=wrong");
  cookies().set("amc-staff", `${found.id}:${found.role}:${encodeURIComponent(found.name)}`, { path: "/", maxAge: 60 * 60 * 12, httpOnly: true, sameSite: "lax" });
  redirect("/dashboard?loggedin=1");
}
export async function logoutStaff() {
  cookies().delete("amc-staff");
  redirect("/");
}
export async function addStaff(formData: FormData) {
  const name = str(formData.get("name"));
  const username = str(formData.get("username")).trim().toLowerCase() || usernameFromName(name);
  const password = str(formData.get("password"));
  await prisma.staff.create({
    data: { name, username, passwordHash: password ? hashPassword(password) : "", role: str(formData.get("role")) || "OTHER", department: str(formData.get("department")), about: str(formData.get("about")), photoUrl: str(formData.get("photoUrl")), phone: str(formData.get("phone")), canReceptionBilling: formData.get("canReceptionBilling") === "on" },
  });
  revalidatePath("/admin");
  revalidatePath("/staff-login");
}
export async function updateStaff(formData: FormData) {
  const password = str(formData.get("password"));
  const username = str(formData.get("username")).trim().toLowerCase();
  await prisma.staff.update({
    where: { id: num(formData.get("id")) },
    data: { name: str(formData.get("name")), username: username || undefined, passwordHash: password ? hashPassword(password) : undefined, role: str(formData.get("role")), department: str(formData.get("department")), about: str(formData.get("about")), photoUrl: str(formData.get("photoUrl")), phone: str(formData.get("phone")), canReceptionBilling: formData.get("canReceptionBilling") === "on", active: formData.get("active") === "on" },
  });
  revalidatePath("/admin");
}
export async function deleteStaff(formData: FormData) {
  await prisma.staff.delete({ where: { id: num(formData.get("id")) } });
  revalidatePath("/admin");
}

// ---------- Admin / Setup ----------
export async function addDoctor(formData: FormData) {
  await prisma.doctor.create({ data: { name: str(formData.get("name")), department: str(formData.get("department")), fee: num(formData.get("fee"), 500), qualification: str(formData.get("qualification")), about: str(formData.get("about")), photoUrl: str(formData.get("photoUrl")) } });
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/");
}
export async function updateDoctor(formData: FormData) {
  await prisma.doctor.update({ where: { id: num(formData.get("id")) }, data: { name: str(formData.get("name")), department: str(formData.get("department")), fee: num(formData.get("fee"), 500), qualification: str(formData.get("qualification")), about: str(formData.get("about")), photoUrl: str(formData.get("photoUrl")), active: formData.get("active") === "on" } });
  revalidatePath("/admin");
  revalidatePath("/");
}
export async function deleteDoctor(formData: FormData) {
  await prisma.doctor.delete({ where: { id: num(formData.get("id")) } });
  revalidatePath("/admin");
}
export async function addLabTest(formData: FormData) {
  await prisma.labTest.create({ data: { name: str(formData.get("name")), category: str(formData.get("category")) || "Blood", price: num(formData.get("price")), normalRange: str(formData.get("normalRange")) } });
  revalidatePath("/setup");
  revalidatePath("/admin");
}
export async function updateLabTest(formData: FormData) {
  await prisma.labTest.update({ where: { id: num(formData.get("id")) }, data: { name: str(formData.get("name")), category: str(formData.get("category")) || "Blood", price: num(formData.get("price")), normalRange: str(formData.get("normalRange")) } });
  revalidatePath("/admin");
}
export async function deleteLabTest(formData: FormData) {
  await prisma.labTest.delete({ where: { id: num(formData.get("id")) } });
  revalidatePath("/admin");
}
export async function addMedicine(formData: FormData) {
  await prisma.medicine.create({
    data: { brandName: str(formData.get("brandName")), generic: str(formData.get("generic")), strength: str(formData.get("strength")), category: str(formData.get("category")) || "General", dosageForm: str(formData.get("dosageForm")) || "Tablet", manufacturer: str(formData.get("manufacturer")), expiry: str(formData.get("expiry")), stock: num(formData.get("stock")), price: num(formData.get("price")), packSize: str(formData.get("packSize")) || "10 tablets", tabletsPerPack: num(formData.get("tabletsPerPack"), 10) || 10 },
  });
  revalidatePath("/setup");
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
}
export async function updateMedicine(formData: FormData) {
  await prisma.medicine.update({
    where: { id: num(formData.get("id")) },
    data: { brandName: str(formData.get("brandName")), generic: str(formData.get("generic")), strength: str(formData.get("strength")), category: str(formData.get("category")) || "General", dosageForm: str(formData.get("dosageForm")) || "Tablet", manufacturer: str(formData.get("manufacturer")), expiry: str(formData.get("expiry")), stock: num(formData.get("stock")), price: num(formData.get("price")), packSize: str(formData.get("packSize")) || "10 tablets", tabletsPerPack: num(formData.get("tabletsPerPack"), 10) || 10 },
  });
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
}
export async function deleteMedicine(formData: FormData) {
  await prisma.medicine.delete({ where: { id: num(formData.get("id")) } });
  revalidatePath("/admin");
  revalidatePath("/pharmacy");
}
export async function updateMedicineStock(formData: FormData) {
  await prisma.medicine.update({ where: { id: num(formData.get("id")) }, data: { stock: num(formData.get("stock")) } });
  revalidatePath("/pharmacy");
  revalidatePath("/setup");
}
export async function updateSettings(formData: FormData) {
  const pairs: [string, string][] = [
    ["registrationFee", str(formData.get("registrationFee"))],
    ["clinicPhone", str(formData.get("clinicPhone"))],
    ["clinicAddress", str(formData.get("clinicAddress"))],
    ["clinicTimings", str(formData.get("clinicTimings"))],
  ];
  for (const [key, value] of pairs) {
    if (value) await prisma.clinicSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  revalidatePath("/admin");
  revalidatePath("/");
}
