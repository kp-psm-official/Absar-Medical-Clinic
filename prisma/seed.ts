import { PrismaClient, Prisma } from "@prisma/client";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { MEDICINES, LAB_TESTS } from "./catalogue";
import { LAB_PARAMETERS, categoryForGeneric } from "./labPanels";
import { hashPassword } from "../src/lib/auth";

const prisma = new PrismaClient();

// AMC seed v3 - idempotent. Never wipes clinic data.
// - Doctors: created only if none exist; existing doctors get about/photo
//   filled in only when those fields are empty. The two main doctors
//   (Dr. Ahmed Khan, Dr. Bilal Ahmed) are marked once, guarded by a
//   setting, so Admin can unmark them later without a redeploy undoing it.
// - Medicines / lab tests: added by name when missing, never duplicated,
//   never deleted, never re-priced (admin prices win).
// - DRAP medicine list: prisma/medinfobase-pakistan-prices.csv
//   (MedInfoBase snapshot 2026-12-05, official DRAP prices) is imported
//   once, guarded by the medinfobase_imported setting, all with stock 0.
// - Lab test parameters (Pakistani standard panels, e.g. CBC) are added
//   for each test only when that test has no parameters yet.
// - Staff + clinic settings: created only when missing.
async function main() {
  console.log("Seeding ABSAR MEDICAL CLINIC (AMC) v3...");

  const doctorData = [
    { name: "Dr. Ahmed Khan", department: "General Medicine", fee: 500, qualification: "MBBS, FCPS (Medicine)", about: "Senior general physician with 15 years of experience in general medicine, fever, diabetes and stomach problems. Head of the clinic.", photoUrl: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80", mainDoctor: true },
    { name: "Dr. Fatima Noor", department: "Pediatrics", fee: 600, qualification: "MBBS, DCH (Child Health)", about: "Child specialist. Cares for newborns, children and vaccination, fever, cough and growth problems.", photoUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80", mainDoctor: false },
    { name: "Dr. Bilal Ahmed", department: "Cardiology", fee: 800, qualification: "MBBS, FCPS (Cardiology)", about: "Heart specialist. Blood pressure, chest pain, ECG and heart disease care.", photoUrl: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80", mainDoctor: true },
    { name: "Dr. Ayesha Siddiqui", department: "Gynecology", fee: 700, qualification: "MBBS, FCPS (Obs & Gynae)", about: "Women's health specialist. Pregnancy care, delivery advice and women's health problems.", photoUrl: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80", mainDoctor: false },
  ];
  // Doctors are seeded ONCE (guarded by the doctors_seeded setting).
  // After that Admin manages doctors entirely — including after the
  // clinic is cleared to start clean, a redeploy never re-adds them.
  const doctorsSeeded = await prisma.clinicSetting.findUnique({ where: { key: "doctors_seeded" } });
  if (!doctorsSeeded) {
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
    await prisma.clinicSetting.create({ data: { key: "doctors_seeded", value: "1" } });
  } else {
    console.log("Doctors already seeded once — Admin manages doctors now, skipping.");
  }
  // Mark the two main doctors once (Admin can change this later in the
  // Admin portal; the setting stops a redeploy from undoing the change).
  const mainSeeded = await prisma.clinicSetting.findUnique({ where: { key: "main_doctors_seeded" } });
  if (!mainSeeded) {
    await prisma.doctor.updateMany({ where: { name: { in: ["Dr. Ahmed Khan", "Dr. Bilal Ahmed"] } }, data: { mainDoctor: true } });
    await prisma.clinicSetting.create({ data: { key: "main_doctors_seeded", value: "1" } });
    console.log("Main doctors marked: Dr. Ahmed Khan, Dr. Bilal Ahmed.");
  }

  let addedTests = 0;
  for (const t of LAB_TESTS) {
    const ex = await prisma.labTest.findFirst({ where: { name: t.name } });
    if (!ex) { await prisma.labTest.create({ data: t }); addedTests++; }
  }
  console.log("Lab tests added:", addedTests, "total in catalogue:", LAB_TESTS.length);

  // Lab test parameters (Pakistani standard panels). Added only for
  // tests that have no parameters yet, so admin edits are never lost.
  let addedParams = 0;
  const allTests = await prisma.labTest.findMany({ select: { id: true, name: true, normalRange: true } });
  for (const t of allTests) {
    const count = await prisma.labTestParameter.count({ where: { labTestId: t.id } });
    if (count > 0) continue;
    const panel = LAB_PARAMETERS[t.name];
    const rows = panel
      ? panel.map((p, i) => ({ labTestId: t.id, name: p.name, unit: p.unit, normalRange: p.range, sortOrder: i }))
      : [{ labTestId: t.id, name: t.name, unit: "", normalRange: t.normalRange || "", sortOrder: 0 }];
    await prisma.labTestParameter.createMany({ data: rows });
    addedParams += rows.length;
  }
  console.log("Lab test parameters added:", addedParams);

  let addedMeds = 0;
  for (const m of MEDICINES) {
    const ex = await prisma.medicine.findFirst({ where: { brandName: m.brandName, strength: m.strength } });
    if (!ex) {
      await prisma.medicine.create({ data: { brandName: m.brandName, generic: m.generic, strength: m.strength, category: m.category, dosageForm: m.dosageForm, manufacturer: m.manufacturer, expiry: "2027-06", stock: m.stock, price: m.price, packSize: m.packSize, tabletsPerPack: m.tabletsPerPack, source: "curated" } });
      addedMeds++;
    }
  }
  console.log("Medicines added:", addedMeds, "total in catalogue:", MEDICINES.length);

  await importMedInfoBase();

  // STAFF RESET (one-time, 2026-12-05): remove ALL staff accounts and
  // create ONE new admin account, username "admin", password "admin@123".
  // Guarded by the staff_reset_admin_only_v1 setting, so it runs once
  // and never resets a password Admin changes later in the Admin portal.
  // Admin adds any further staff from the Admin portal; only Admin can
  // add staff. The old seeded receptionist / lab / pharmacist / nurse
  // accounts are deleted by this reset and are never re-created.
  const ADMIN_INITIAL_PASSWORD = "admin@123";
  const staffReset = await prisma.clinicSetting.findUnique({ where: { key: "staff_reset_admin_only_v1" } });
  if (!staffReset) {
    await prisma.staff.deleteMany({});
    await prisma.staff.create({
      data: {
        name: "Clinic Admin",
        username: "admin",
        passwordHash: hashPassword(ADMIN_INITIAL_PASSWORD),
        role: "ADMIN",
        department: "Administration",
        about: "Clinic administrator. Can add, remove or edit anything, including all fees.",
        photoUrl: "",
        canReceptionBilling: true,
      },
    });
    await prisma.clinicSetting.create({ data: { key: "staff_reset_admin_only_v1", value: "1" } });
    console.log("Staff reset: all staff removed, new admin account created (username admin).");
  } else {
    console.log("Staff reset already done once — Admin manages staff now, skipping.");
  }
  console.log("Staff accounts checked.");

  const settings = [
    { key: "registrationFee", value: "200" },
    { key: "clinicPhone", value: "0315-8306218" },
    { key: "clinicAddress", value: "Mardan, Khyber Pakhtunkhwa, Pakistan" },
    { key: "clinicTimings", value: "9:00 AM - 6:00 PM, Monday to Saturday" },
    { key: "homepagePhotoUrl", value: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80" },
  ];
  for (const s of settings) {
    await prisma.clinicSetting.upsert({ where: { key: s.key }, update: {}, create: s });
  }
  console.log("Seed done.");
}

// Import the MedInfoBase DRAP price list (20,674 priced packs,
// snapshot 2026-12-05, source: official DRAP prices via
// https://medinfobase.com/price-observatory/data.csv — free for
// non-commercial use with attribution; commercial re-use needs
// MedInfoBase permission). Runs ONCE, guarded by the
// medinfobase_imported setting. Every imported medicine has stock 0;
// Admin updates quantities later in the Admin portal. Existing
// medicines (the curated AMC list) are never duplicated or re-priced.
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else inQuotes = false;
      } else cur += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

async function importMedInfoBase() {
  const flag = await prisma.clinicSetting.findUnique({ where: { key: "medinfobase_imported" } });
  // Skip only a real import. An earlier build set this flag to "0"
  // because the CSV's first line is a "#" comment, so the header was
  // misread and nothing imported — a "0" flag must re-run, not skip.
  if (flag && parseInt(flag.value || "0", 10) > 0) { console.log("MedInfoBase DRAP list already imported, skipping."); return; }
  if (flag) await prisma.clinicSetting.delete({ where: { key: "medinfobase_imported" } });
  const csvPath = join(process.cwd(), "prisma", "medinfobase-pakistan-prices.csv");
  if (!existsSync(csvPath)) { console.log("MedInfoBase CSV not found, skipping import."); return; }
  const rawLines = readFileSync(csvPath, "utf-8").split(/\r?\n/).filter((l) => l.trim().length > 0);
  // The file starts with a "#" comment line — the header is the first
  // line that is not a comment.
  const lines = rawLines.filter((l) => !l.trim().startsWith("#"));
  const header = parseCsvLine(lines[0]);
  const idx = (name: string) => header.indexOf(name);
  const existing = await prisma.medicine.findMany({ select: { brandName: true, strength: true, dosageForm: true, packSize: true, manufacturer: true } });
  const seen = new Set(existing.map((m) => [m.brandName, m.strength, m.dosageForm, m.packSize, m.manufacturer].join("|").toLowerCase()));
  let imported = 0;
  let batch: Prisma.MedicineCreateManyInput[] = [];
  const flush = async () => {
    if (batch.length === 0) return;
    await prisma.medicine.createMany({ data: batch });
    imported += batch.length;
    batch = [];
  };
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const brand = (cols[idx("brand")] || "").trim();
    const generic = (cols[idx("generic")] || "").trim();
    const price = Math.round(parseFloat(cols[idx("price_pkr")] || "0") || 0);
    if (!brand || price <= 0) continue;
    const strength = (cols[idx("strength")] || "").trim();
    const formRaw = (cols[idx("dosage_form")] || "Tablet").trim();
    const form = formRaw.charAt(0).toUpperCase() + formRaw.slice(1);
    const pack = (cols[idx("pack_size")] || "").trim();
    const company = (cols[idx("company")] || "").trim();
    const key = [brand, strength, form, pack, company].join("|").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const packNum = parseInt(pack, 10);
    batch.push({
      brandName: brand,
      generic,
      strength,
      category: categoryForGeneric(generic),
      dosageForm: form,
      manufacturer: company,
      expiry: "",
      stock: 0,
      lowStockAt: 10,
      price,
      packSize: pack || "1 pack",
      tabletsPerPack: Number.isFinite(packNum) && packNum > 0 ? packNum : 1,
      source: "medinfobase-drap-2026-12-05",
      drapRegNo: (cols[idx("drap_registration_no")] || "").trim(),
    });
    if (batch.length >= 2000) await flush();
  }
  await flush();
  await prisma.clinicSetting.create({ data: { key: "medinfobase_imported", value: String(imported) } });
  console.log(`MedInfoBase DRAP list imported: ${imported} medicines (stock 0).`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
