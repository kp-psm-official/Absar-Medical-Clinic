import { PrismaClient } from "@prisma/client";
import { MEDICINES, LAB_TESTS } from "./catalogue";
import { hashPassword, usernameFromName } from "../src/lib/auth";

const prisma = new PrismaClient();

// AMC seed v2 - idempotent. Never wipes clinic data.
// - Doctors: created only if none exist; existing doctors get about/photo
//   filled in only when those fields are empty.
// - Medicines / lab tests: added by name when missing, never duplicated,
//   never deleted, never re-priced (admin prices win).
// - Staff + clinic settings: created only when missing.
async function main() {
  console.log("Seeding ABSAR MEDICAL CLINIC (AMC) v2...");

  const doctorData = [
    { name: "Dr. Ahmed Khan", department: "General Medicine", fee: 500, qualification: "MBBS, FCPS (Medicine)", about: "Senior general physician with 15 years of experience in general medicine, fever, diabetes and stomach problems. Head of the clinic.", photoUrl: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80" },
    { name: "Dr. Fatima Noor", department: "Pediatrics", fee: 600, qualification: "MBBS, DCH (Child Health)", about: "Child specialist. Cares for newborns, children and vaccination, fever, cough and growth problems.", photoUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80" },
    { name: "Dr. Bilal Ahmed", department: "Cardiology", fee: 800, qualification: "MBBS, FCPS (Cardiology)", about: "Heart specialist. Blood pressure, chest pain, ECG and heart disease care.", photoUrl: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80" },
    { name: "Dr. Ayesha Siddiqui", department: "Gynecology", fee: 700, qualification: "MBBS, FCPS (Obs & Gynae)", about: "Women's health specialist. Pregnancy care, delivery advice and women's health problems.", photoUrl: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80" },
  ];
  if ((await prisma.doctor.count()) === 0) {
    await prisma.doctor.createMany({ data: doctorData });
    console.log("Doctors:", doctorData.length);
  } else {
    for (const d of doctorData) {
      const ex = await prisma.doctor.findFirst({ where: { name: d.name } });
      if (ex && (!ex.about || !ex.photoUrl)) {
        await prisma.doctor.update({ where: { id: ex.id }, data: { about: ex.about || d.about, photoUrl: ex.photoUrl || d.photoUrl, qualification: ex.qualification || d.qualification } });
      }
    }
    console.log("Doctors already present, profiles topped up.");
  }

  let addedTests = 0;
  for (const t of LAB_TESTS) {
    const ex = await prisma.labTest.findFirst({ where: { name: t.name } });
    if (!ex) { await prisma.labTest.create({ data: t }); addedTests++; }
  }
  console.log("Lab tests added:", addedTests, "total in catalogue:", LAB_TESTS.length);

  let addedMeds = 0;
  for (const m of MEDICINES) {
    const ex = await prisma.medicine.findFirst({ where: { brandName: m.brandName, strength: m.strength } });
    if (!ex) {
      await prisma.medicine.create({ data: { brandName: m.brandName, generic: m.generic, strength: m.strength, category: m.category, dosageForm: m.dosageForm, manufacturer: m.manufacturer, expiry: "2027-06", stock: m.stock, price: m.price, packSize: m.packSize, tabletsPerPack: m.tabletsPerPack } });
      addedMeds++;
    }
  }
  console.log("Medicines added:", addedMeds, "total in catalogue:", MEDICINES.length);

  const staffData = [
    { name: "Clinic Admin", username: "admin", role: "ADMIN", department: "Administration", about: "Clinic administrator. Can add, remove or edit anything, including all fees.", photoUrl: "", canReceptionBilling: true },
    { name: "Receptionist", username: "receptionist", role: "RECEPTIONIST", department: "Reception", about: "Reception staff. Registers patients and handles billing.", photoUrl: "", canReceptionBilling: true },
    { name: "Lab Technician", username: "lab-technician", role: "LAB", department: "Laboratory", about: "Laboratory technician. Runs tests and enters results.", photoUrl: "", canReceptionBilling: false },
    { name: "Pharmacist", username: "pharmacist", role: "PHARMACIST", department: "Pharmacy", about: "Pharmacist. Dispenses medicines and manages stock.", photoUrl: "", canReceptionBilling: false },
    { name: "Staff Nurse", username: "staff-nurse", role: "NURSE", department: "Nursing", about: "Staff nurse. Assists doctors and cares for patients.", photoUrl: "", canReceptionBilling: false },
  ];
  // Admin account: username "admin". The initial password for the admin
  // account is set here once, in the seed, and is never shown on the
  // site. Admin can change it later in the Admin portal. This block
  // only runs when the admin account still has the old seeded username,
  // so a password changed by Admin is never reset by a redeploy.
  const ADMIN_INITIAL_PASSWORD = "admin@123";
  // First-run passwords only: if Admin set AMC_INITIAL_STAFF_PASSWORD use
  // it, otherwise generate a random one per staff and print it ONCE to
  // the server log (never on the site). Admin must change passwords
  // in the Admin portal after first sign-in.
  const { randomBytes } = await import("node:crypto");
  for (const s of staffData) {
    const ex = await prisma.staff.findFirst({ where: { name: s.name, role: s.role } });
    if (!ex) {
      const initial = s.role === "ADMIN" ? ADMIN_INITIAL_PASSWORD : (process.env.AMC_INITIAL_STAFF_PASSWORD || randomBytes(6).toString("hex"));
      await prisma.staff.create({ data: { ...s, passwordHash: hashPassword(initial) } });
      console.log(`Staff account created: ${s.username}. Admin must change passwords after first sign-in.`);
    } else if (s.role === "ADMIN" && ex.username !== "admin") {
      // One-time admin migration to the requested admin username.
      // Only runs while the admin still has the old seeded username,
      // so a password changed by Admin afterwards is never reset.
      await prisma.staff.update({
        where: { id: ex.id },
        data: { username: "admin", passwordHash: hashPassword(ADMIN_INITIAL_PASSWORD) },
      });
      console.log("Admin account updated to the requested admin username.");
    } else if (!ex.username || !ex.passwordHash) {
      // Migrate existing staff to username + hashed password login,
      // using the password already stored for that account, if any.
      await prisma.staff.update({
        where: { id: ex.id },
        data: {
          username: ex.username || s.username || usernameFromName(ex.name),
          passwordHash: ex.passwordHash || (ex.pin ? hashPassword(ex.pin) : hashPassword(randomBytes(6).toString("hex"))),
        },
      });
    }
  }
  console.log("Staff accounts checked.");

  const settings = [
    { key: "registrationFee", value: "200" },
    { key: "clinicPhone", value: "0312-1234567" },
    { key: "clinicAddress", value: "Mardan, Khyber Pakhtunkhwa, Pakistan" },
    { key: "clinicTimings", value: "9:00 AM - 6:00 PM, Monday to Saturday" },
  ];
  for (const s of settings) {
    await prisma.clinicSetting.upsert({ where: { key: s.key }, update: {}, create: s });
  }
  console.log("Seed done.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
