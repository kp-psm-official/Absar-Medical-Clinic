import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// SAMPLE DATA - clearly marked sample. The clinic must edit / replace
// medicine prices with its own Pakistan price list before real use.
// Prices below are sample PKR prices only.
async function main() {
  console.log("Seeding ABSAR MEDICAL CLINIC (AMC) - SAMPLE data...");

  // Idempotent: only seed a fresh/empty database. Never wipe existing
  // clinic data on redeploy (the Vercel build runs this script).
  const existingDoctors = await prisma.doctor.count();
  const existingMedicines = await prisma.medicine.count();
  const existingLabTests = await prisma.labTest.count();
  if (existingDoctors > 0 || existingMedicines > 0 || existingLabTests > 0) {
    console.log(
      `Seed skipped: database already has ${existingDoctors} doctors, ${existingLabTests} lab tests, ${existingMedicines} medicines.`
    );
    return;
  }

  const doctors = await Promise.all([
    prisma.doctor.create({ data: { name: "Dr. Ahmed Khan", department: "General Medicine", fee: 500 } }),
    prisma.doctor.create({ data: { name: "Dr. Fatima Noor", department: "Pediatrics", fee: 600 } }),
    prisma.doctor.create({ data: { name: "Dr. Bilal Ahmed", department: "Cardiology", fee: 800 } }),
    prisma.doctor.create({ data: { name: "Dr. Ayesha Siddiqui", department: "Gynecology", fee: 700 } }),
  ]);
  console.log("Doctors:", doctors.length);

  const labTests = [
    { name: "CBC (Complete Blood Count)", price: 600, normalRange: "Hb 12-16 g/dL" },
    { name: "Blood Sugar Fasting", price: 300, normalRange: "70-99 mg/dL" },
    { name: "HbA1c", price: 1200, normalRange: "Below 5.7%" },
    { name: "Lipid Profile", price: 1500, normalRange: "Cholesterol < 200 mg/dL" },
    { name: "Liver Function Test (LFT)", price: 1200, normalRange: "As per lab report" },
    { name: "Urine Complete Examination", price: 400, normalRange: "Normal" },
    { name: "X-Ray Chest", price: 1000, normalRange: "Normal" },
    { name: "ECG", price: 800, normalRange: "Normal sinus rhythm" },
  ];
  await prisma.labTest.createMany({ data: labTests });
  console.log("Lab tests:", labTests.length);

  // 12 common Pakistan medicines - SAMPLE prices in PKR, edit in Pharmacy / Setup.
  const medicines = [
    { brandName: "Panadol", generic: "Paracetamol", strength: "500mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "GSK", expiry: "2027-06", stock: 200, price: 50 },
    { brandName: "Panadol Extra", generic: "Paracetamol + Caffeine", strength: "500mg / 65mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "GSK", expiry: "2027-06", stock: 150, price: 80 },
    { brandName: "Augmentin", generic: "Amoxicillin + Clavulanic Acid", strength: "625mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "GSK", expiry: "2026-12", stock: 60, price: 850 },
    { brandName: "Zithromax", generic: "Azithromycin", strength: "500mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Pfizer", expiry: "2027-03", stock: 80, price: 650 },
    { brandName: "Flagyl", generic: "Metronidazole", strength: "400mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Sanofi", expiry: "2027-01", stock: 120, price: 120 },
    { brandName: "Risek", generic: "Omeprazole", strength: "20mg", category: "Acidity / Gastric", dosageForm: "Capsule", manufacturer: "Getz Pharma", expiry: "2027-05", stock: 100, price: 350 },
    { brandName: "Arinac", generic: "Ibuprofen + Paracetamol", strength: "400mg / 325mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Abbott", expiry: "2026-11", stock: 90, price: 180 },
    { brandName: "Brufen", generic: "Ibuprofen", strength: "400mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Abbott", expiry: "2027-02", stock: 110, price: 150 },
    { brandName: "Glucophage", generic: "Metformin", strength: "500mg", category: "Diabetes", dosageForm: "Tablet", manufacturer: "Merck", expiry: "2027-04", stock: 70, price: 220 },
    { brandName: "Concor", generic: "Bisoprolol", strength: "5mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Merck", expiry: "2027-08", stock: 50, price: 420 },
    { brandName: "Ventolin Inhaler", generic: "Salbutamol", strength: "100mcg", category: "Asthma", dosageForm: "Inhaler", manufacturer: "GSK", expiry: "2026-10", stock: 30, price: 550 },
    { brandName: "ORS Sachet", generic: "Oral Rehydration Salts", strength: "1 sachet", category: "Rehydration", dosageForm: "Sachet", manufacturer: "Generic", expiry: "2027-09", stock: 300, price: 40 },
  ];
  await prisma.medicine.createMany({ data: medicines });
  console.log("Medicines (SAMPLE):", medicines.length);

  console.log("Seed done. Start with: npm run dev  ->  http://localhost:3000");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
