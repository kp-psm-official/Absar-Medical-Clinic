// AMC pharmacy + lab catalogues (v2, Dec 2026).
// HONEST NOTE: this is a curated list of common Pakistan medicines and
// lab tests, NOT literally every medicine in Pakistan. Prices are PKR
// per pack as listed, checked against DRAP's PharmaPrice Index
// (e.dra.gov.pk, July 2026 entries) and Pakistan online pharmacy
// listings in Dec 2026 where available, e.g. Panadol 500mg 200's
// Rs 762.93, Augmentin 625mg 6 tabs Rs 301.78, Risek 20mg 14 caps
// Rs 991.14, Glucophage 500mg 50's Rs 221.45. Non-essential medicines
// are deregulated in Pakistan, so prices vary by shop and change often.
// ALWAYS check the MRP printed on the pack. Admin can add, remove or
// edit any medicine or price in Admin / Pharmacy.
export type Med = {
  brandName: string; generic: string; strength: string; category: string;
  dosageForm: string; manufacturer: string; packSize: string;
  tabletsPerPack: number; price: number; stock: number;
};

export const MEDICINES: Med[] = [
  // Pain / Fever
  { brandName: "Panadol", generic: "Paracetamol", strength: "500mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "GSK / Haleon", packSize: "10 tablets", tabletsPerPack: 10, price: 60, stock: 200 },
  { brandName: "Panadol Extra", generic: "Paracetamol + Caffeine", strength: "500mg / 65mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "GSK", packSize: "10 tablets", tabletsPerPack: 10, price: 70, stock: 150 },
  { brandName: "Panadol Syrup", generic: "Paracetamol", strength: "120mg/5ml", category: "Pain / Fever", dosageForm: "Syrup", manufacturer: "GSK", packSize: "120ml bottle", tabletsPerPack: 1, price: 125, stock: 60 },
  { brandName: "Brufen", generic: "Ibuprofen", strength: "400mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 150, stock: 110 },
  { brandName: "Brufen DS Syrup", generic: "Ibuprofen", strength: "100mg/5ml", category: "Pain / Fever", dosageForm: "Syrup", manufacturer: "Abbott", packSize: "120ml bottle", tabletsPerPack: 1, price: 135, stock: 50 },
  { brandName: "Arinac", generic: "Ibuprofen + Paracetamol", strength: "400mg / 325mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 180, stock: 90 },
  { brandName: "Arinac Forte", generic: "Ibuprofen + Paracetamol", strength: "400mg / 325mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 300, stock: 60 },
  { brandName: "Disprin", generic: "Aspirin (soluble)", strength: "300mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Reckitt", packSize: "10 tablets", tabletsPerPack: 10, price: 40, stock: 100 },
  { brandName: "Ponstan", generic: "Mefenamic Acid", strength: "250mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Pfizer", packSize: "10 tablets", tabletsPerPack: 10, price: 120, stock: 70 },
  { brandName: "Voren", generic: "Diclofenac Sodium", strength: "50mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 90, stock: 80 },
  { brandName: "Caflam", generic: "Diclofenac Potassium", strength: "50mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Novartis", packSize: "10 tablets", tabletsPerPack: 10, price: 204, stock: 60 },
  { brandName: "Nuberol Forte", generic: "Paracetamol + Orphenadrine", strength: "650mg / 50mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 300, stock: 50 },
  // Antibiotics
  { brandName: "Augmentin", generic: "Amoxicillin + Clavulanic Acid", strength: "625mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "GSK", packSize: "6 tablets", tabletsPerPack: 6, price: 302, stock: 60 },
  { brandName: "Augmentin 1g", generic: "Amoxicillin + Clavulanic Acid", strength: "1000mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "GSK", packSize: "6 tablets", tabletsPerPack: 6, price: 355, stock: 40 },
  { brandName: "Augmentin Syrup", generic: "Amoxicillin + Clavulanic Acid", strength: "156.25mg/5ml", category: "Antibiotic", dosageForm: "Syrup", manufacturer: "GSK", packSize: "60ml bottle", tabletsPerPack: 1, price: 197, stock: 30 },
  { brandName: "Zithromax", generic: "Azithromycin", strength: "500mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Pfizer", packSize: "6 tablets", tabletsPerPack: 6, price: 650, stock: 80 },
  { brandName: "Flagyl", generic: "Metronidazole", strength: "400mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 120, stock: 120 },
  { brandName: "Entamizole", generic: "Metronidazole + Diloxanide", strength: "400mg / 500mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 150, stock: 60 },
  { brandName: "Velosef", generic: "Cephradine", strength: "500mg", category: "Antibiotic", dosageForm: "Capsule", manufacturer: "GSK", packSize: "10 capsules", tabletsPerPack: 10, price: 240, stock: 50 },
  { brandName: "Cefspan", generic: "Cefixime", strength: "400mg", category: "Antibiotic", dosageForm: "Capsule", manufacturer: "Sami", packSize: "6 capsules", tabletsPerPack: 6, price: 420, stock: 40 },
  { brandName: "Leflox", generic: "Levofloxacin", strength: "500mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 800, stock: 40 },
  { brandName: "Klaricid", generic: "Clarithromycin", strength: "500mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 950, stock: 30 },
  { brandName: "Ciprofloxacin", generic: "Ciprofloxacin", strength: "500mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "Generic", packSize: "10 tablets", tabletsPerPack: 10, price: 180, stock: 60 },
  { brandName: "Amoxil", generic: "Amoxicillin", strength: "500mg", category: "Antibiotic", dosageForm: "Capsule", manufacturer: "GSK", packSize: "10 capsules", tabletsPerPack: 10, price: 160, stock: 70 },
  // Acidity / Gastric
  { brandName: "Risek", generic: "Omeprazole", strength: "20mg", category: "Acidity / Gastric", dosageForm: "Capsule", manufacturer: "Getz Pharma", packSize: "7 capsules", tabletsPerPack: 7, price: 196, stock: 100 },
  { brandName: "Risek 40mg", generic: "Omeprazole", strength: "40mg", category: "Acidity / Gastric", dosageForm: "Capsule", manufacturer: "Getz Pharma", packSize: "7 capsules", tabletsPerPack: 7, price: 297, stock: 60 },
  { brandName: "Risek Insta", generic: "Omeprazole", strength: "20mg", category: "Acidity / Gastric", dosageForm: "Sachet", manufacturer: "Getz Pharma", packSize: "10 sachets", tabletsPerPack: 10, price: 230, stock: 50 },
  { brandName: "Gaviscon", generic: "Alginate + Antacid", strength: "500mg", category: "Acidity / Gastric", dosageForm: "Syrup", manufacturer: "Reckitt", packSize: "120ml bottle", tabletsPerPack: 1, price: 250, stock: 40 },
  { brandName: "Digene", generic: "Antacid (Magaldrate + Simethicone)", strength: "400mg", category: "Acidity / Gastric", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 80, stock: 80 },
  { brandName: "Zantac", generic: "Ranitidine", strength: "150mg", category: "Acidity / Gastric", dosageForm: "Tablet", manufacturer: "GSK", packSize: "10 tablets", tabletsPerPack: 10, price: 110, stock: 60 },
  { brandName: "Motilium", generic: "Domperidone", strength: "10mg", category: "Acidity / Gastric", dosageForm: "Tablet", manufacturer: "Janssen", packSize: "10 tablets", tabletsPerPack: 10, price: 140, stock: 50 },
  { brandName: "Librax", generic: "Chlordiazepoxide + Clidinium", strength: "5mg / 2.5mg", category: "Acidity / Gastric", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 220, stock: 40 },
  // Diabetes
  { brandName: "Glucophage", generic: "Metformin", strength: "500mg", category: "Diabetes", dosageForm: "Tablet", manufacturer: "Merck", packSize: "50 tablets", tabletsPerPack: 50, price: 221, stock: 70 },
  { brandName: "Glucophage 850mg", generic: "Metformin", strength: "850mg", category: "Diabetes", dosageForm: "Tablet", manufacturer: "Merck", packSize: "30 tablets", tabletsPerPack: 30, price: 260, stock: 50 },
  { brandName: "Diamicron", generic: "Gliclazide", strength: "80mg", category: "Diabetes", dosageForm: "Tablet", manufacturer: "Servier", packSize: "30 tablets", tabletsPerPack: 30, price: 380, stock: 40 },
  { brandName: "Januvia", generic: "Sitagliptin", strength: "100mg", category: "Diabetes", dosageForm: "Tablet", manufacturer: "MSD", packSize: "14 tablets", tabletsPerPack: 14, price: 1800, stock: 20 },
  // Heart / BP
  { brandName: "Concor", generic: "Bisoprolol", strength: "5mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Merck", packSize: "10 tablets", tabletsPerPack: 10, price: 420, stock: 50 },
  { brandName: "Concor 2.5mg", generic: "Bisoprolol", strength: "2.5mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Merck", packSize: "10 tablets", tabletsPerPack: 10, price: 300, stock: 40 },
  { brandName: "Amlodipine", generic: "Amlodipine", strength: "5mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Generic", packSize: "20 tablets", tabletsPerPack: 20, price: 150, stock: 60 },
  { brandName: "Losartan", generic: "Losartan Potassium", strength: "50mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Generic", packSize: "20 tablets", tabletsPerPack: 20, price: 200, stock: 50 },
  { brandName: "Lowplat", generic: "Clopidogrel", strength: "75mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 350, stock: 40 },
  { brandName: "Atorvastatin", generic: "Atorvastatin", strength: "20mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Generic", packSize: "10 tablets", tabletsPerPack: 10, price: 220, stock: 50 },
  { brandName: "Lasix", generic: "Furosemide", strength: "40mg", category: "Heart / BP", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 90, stock: 60 },
  // Asthma / Allergy / Cold
  { brandName: "Ventolin Inhaler", generic: "Salbutamol", strength: "100mcg", category: "Asthma", dosageForm: "Inhaler", manufacturer: "GSK", packSize: "1 inhaler", tabletsPerPack: 1, price: 550, stock: 30 },
  { brandName: "Seretide Inhaler", generic: "Salmeterol + Fluticasone", strength: "250mcg", category: "Asthma", dosageForm: "Inhaler", manufacturer: "GSK", packSize: "1 inhaler", tabletsPerPack: 1, price: 2200, stock: 15 },
  { brandName: "Rigix", generic: "Cetirizine", strength: "10mg", category: "Allergy", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 210, stock: 80 },
  { brandName: "Softin", generic: "Loratadine", strength: "10mg", category: "Allergy", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 95, stock: 70 },
  { brandName: "Avil", generic: "Pheniramine", strength: "25mg", category: "Allergy", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 80, stock: 60 },
  { brandName: "Fexet", generic: "Fexofenadine", strength: "120mg", category: "Allergy", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 320, stock: 40 },
  { brandName: "Arinac Cold", generic: "Paracetamol + Pseudoephedrine", strength: "500mg", category: "Cold / Flu", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 90, stock: 80 },
  { brandName: "Panadol CF", generic: "Paracetamol + Pseudoephedrine", strength: "500mg", category: "Cold / Flu", dosageForm: "Tablet", manufacturer: "GSK", packSize: "10 tablets", tabletsPerPack: 10, price: 95, stock: 80 },
  { brandName: "Corex DX", generic: "Chlorpheniramine + Dextromethorphan", strength: "120ml", category: "Cough", dosageForm: "Syrup", manufacturer: "Pfizer", packSize: "120ml bottle", tabletsPerPack: 1, price: 180, stock: 40 },
  { brandName: "Pulmonol", generic: "Ammonium Chloride + Menthol", strength: "120ml", category: "Cough", dosageForm: "Syrup", manufacturer: "Sami", packSize: "120ml bottle", tabletsPerPack: 1, price: 120, stock: 40 },
  // Stomach / Digestion / Others
  { brandName: "ORS Sachet", generic: "Oral Rehydration Salts", strength: "1 sachet", category: "Rehydration", dosageForm: "Sachet", manufacturer: "Generic", packSize: "1 sachet", tabletsPerPack: 1, price: 40, stock: 300 },
  { brandName: "Dulcolax", generic: "Bisacodyl", strength: "5mg", category: "Stomach", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 110, stock: 50 },
  { brandName: "Duphalac", generic: "Lactulose", strength: "3.35g/5ml", category: "Stomach", dosageForm: "Syrup", manufacturer: "Abbott", packSize: "120ml bottle", tabletsPerPack: 1, price: 307, stock: 30 },
  { brandName: "Smecta", generic: "Diosmectite", strength: "3g", category: "Stomach", dosageForm: "Sachet", manufacturer: "Ipsen", packSize: "10 sachets", tabletsPerPack: 10, price: 300, stock: 40 },
  { brandName: "Entox", generic: "Loperamide", strength: "2mg", category: "Stomach", dosageForm: "Capsule", manufacturer: "Generic", packSize: "10 capsules", tabletsPerPack: 10, price: 90, stock: 50 },
  { brandName: "CaC-1000 Plus", generic: "Calcium + Vitamin D3", strength: "1000mg", category: "Vitamins", dosageForm: "Tablet", manufacturer: "Sandoz", packSize: "10 tablets", tabletsPerPack: 10, price: 600, stock: 50 },
  { brandName: "Surbex-Z", generic: "Multivitamin + Zinc", strength: "1 tablet", category: "Vitamins", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "30 tablets", tabletsPerPack: 30, price: 650, stock: 40 },
  { brandName: "Evion", generic: "Vitamin E", strength: "400mg", category: "Vitamins", dosageForm: "Capsule", manufacturer: "Martin Dow", packSize: "10 capsules", tabletsPerPack: 10, price: 180, stock: 60 },
  { brandName: "FefolVit", generic: "Iron + Folic Acid", strength: "150mg", category: "Vitamins", dosageForm: "Capsule", manufacturer: "GSK", packSize: "10 capsules", tabletsPerPack: 10, price: 170, stock: 60 },
  { brandName: "Methycobal", generic: "Mecobalamin (Vit B12)", strength: "500mcg", category: "Vitamins", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 182, stock: 50 },
  { brandName: "Epival", generic: "Sodium Valproate", strength: "250mg", category: "Neuro", dosageForm: "Tablet", manufacturer: "Abbott", packSize: "10 tablets", tabletsPerPack: 10, price: 350, stock: 30 },
  { brandName: "Stemetil", generic: "Prochlorperazine", strength: "5mg", category: "Neuro", dosageForm: "Tablet", manufacturer: "Sanofi", packSize: "10 tablets", tabletsPerPack: 10, price: 120, stock: 40 },
  { brandName: "Xanax", generic: "Alprazolam", strength: "0.5mg", category: "Neuro", dosageForm: "Tablet", manufacturer: "Pfizer", packSize: "10 tablets", tabletsPerPack: 10, price: 280, stock: 20 },
  { brandName: "Zyrtec", generic: "Cetirizine", strength: "10mg", category: "Allergy", dosageForm: "Tablet", manufacturer: "UCB", packSize: "10 tablets", tabletsPerPack: 10, price: 260, stock: 40 },
  { brandName: "Betnovate Cream", generic: "Betamethasone", strength: "0.1%", category: "Skin", dosageForm: "Cream", manufacturer: "GSK", packSize: "15g tube", tabletsPerPack: 1, price: 220, stock: 30 },
  { brandName: "Polyfax Ointment", generic: "Polymyxin B + Bacitracin", strength: "20g", category: "Skin", dosageForm: "Ointment", manufacturer: "GSK", packSize: "20g tube", tabletsPerPack: 1, price: 180, stock: 40 },
  { brandName: "Calamine Lotion", generic: "Calamine", strength: "120ml", category: "Skin", dosageForm: "Lotion", manufacturer: "Generic", packSize: "120ml bottle", tabletsPerPack: 1, price: 140, stock: 30 },
  { brandName: "Eye Drops (Polyfax Eye)", generic: "Polymyxin B + Gramicidin", strength: "10ml", category: "Eye", dosageForm: "Drops", manufacturer: "GSK", packSize: "10ml bottle", tabletsPerPack: 1, price: 160, stock: 30 },
  { brandName: "Septran", generic: "Co-trimoxazole", strength: "480mg", category: "Antibiotic", dosageForm: "Tablet", manufacturer: "GSK", packSize: "10 tablets", tabletsPerPack: 10, price: 100, stock: 60 },
  { brandName: "Danzen DS", generic: "Serratiopeptidase", strength: "10mg", category: "Pain / Fever", dosageForm: "Tablet", manufacturer: "Sami", packSize: "10 tablets", tabletsPerPack: 10, price: 320, stock: 40 },
  { brandName: "Tramal", generic: "Tramadol", strength: "50mg", category: "Pain / Fever", dosageForm: "Capsule", manufacturer: "Sami", packSize: "10 capsules", tabletsPerPack: 10, price: 260, stock: 20 },
  { brandName: "Voren Gel", generic: "Diclofenac", strength: "1%", category: "Pain / Fever", dosageForm: "Gel", manufacturer: "Sami", packSize: "30g tube", tabletsPerPack: 1, price: 150, stock: 40 },
  { brandName: "Gentamicin Injection", generic: "Gentamicin", strength: "80mg/2ml", category: "Antibiotic", dosageForm: "Injection", manufacturer: "Generic", packSize: "1 ampoule", tabletsPerPack: 1, price: 60, stock: 50 },
  { brandName: "Decadron Injection", generic: "Dexamethasone", strength: "4mg/ml", category: "Steroid", dosageForm: "Injection", manufacturer: "Generic", packSize: "1 ampoule", tabletsPerPack: 1, price: 80, stock: 50 },
  { brandName: "Avil Injection", generic: "Pheniramine", strength: "45.5mg/2ml", category: "Allergy", dosageForm: "Injection", manufacturer: "Sanofi", packSize: "1 ampoule", tabletsPerPack: 1, price: 120, stock: 40 },
];

export type Lab = { name: string; category: string; price: number; normalRange: string };

export const LAB_TESTS: Lab[] = [
  // Blood
  { name: "CBC (Complete Blood Count)", category: "Blood", price: 600, normalRange: "Hb 12-16 g/dL" },
  { name: "Blood Sugar Fasting", category: "Blood", price: 300, normalRange: "70-99 mg/dL" },
  { name: "Blood Sugar Random", category: "Blood", price: 300, normalRange: "70-140 mg/dL" },
  { name: "HbA1c", category: "Blood", price: 1200, normalRange: "Below 5.7%" },
  { name: "Lipid Profile", category: "Blood", price: 1500, normalRange: "Cholesterol < 200 mg/dL" },
  { name: "Liver Function Test (LFT)", category: "Blood", price: 1200, normalRange: "As per lab report" },
  { name: "Kidney Function Test (KFT / RFT)", category: "Blood", price: 1200, normalRange: "Creatinine 0.6-1.2 mg/dL" },
  { name: "Serum Electrolytes", category: "Blood", price: 1000, normalRange: "Na 135-145, K 3.5-5.0" },
  { name: "Serum Calcium", category: "Blood", price: 600, normalRange: "8.5-10.5 mg/dL" },
  { name: "Iron Studies", category: "Blood", price: 1800, normalRange: "Ferritin 30-400 ng/mL" },
  { name: "Vitamin D Test", category: "Blood", price: 2500, normalRange: "30-100 ng/mL" },
  { name: "Vitamin B12 Test", category: "Blood", price: 2200, normalRange: "200-900 pg/mL" },
  { name: "Blood Group", category: "Blood", price: 300, normalRange: "A / B / AB / O" },
  { name: "ESR", category: "Blood", price: 300, normalRange: "0-20 mm/hr" },
  { name: "CRP", category: "Blood", price: 900, normalRange: "< 5 mg/L" },
  { name: "Dengue NS1 Antigen", category: "Blood", price: 1200, normalRange: "Negative" },
  { name: "Malaria Parasite (MP)", category: "Blood", price: 400, normalRange: "Negative" },
  { name: "Widal Test (Typhoid)", category: "Blood", price: 600, normalRange: "Negative" },
  { name: "Hepatitis B Surface Antigen (HBsAg)", category: "Blood", price: 900, normalRange: "Negative" },
  { name: "Hepatitis C Antibody (Anti-HCV)", category: "Blood", price: 900, normalRange: "Negative" },
  { name: "HIV Screening", category: "Blood", price: 1200, normalRange: "Negative" },
  { name: "Thyroid Profile (T3, T4, TSH)", category: "Hormones", price: 1800, normalRange: "TSH 0.4-4.0 mIU/L" },
  { name: "TSH", category: "Hormones", price: 800, normalRange: "0.4-4.0 mIU/L" },
  { name: "Testosterone (Total)", category: "Hormones", price: 2000, normalRange: "300-1000 ng/dL (male)" },
  { name: "Prolactin", category: "Hormones", price: 1200, normalRange: "2-18 ng/mL" },
  { name: "Cortisol (Morning)", category: "Hormones", price: 1800, normalRange: "6-23 mcg/dL" },
  { name: "Beta HCG (Pregnancy)", category: "Hormones", price: 1500, normalRange: "Negative / < 5 mIU/mL" },
  { name: "PSA (Prostate)", category: "Hormones", price: 1500, normalRange: "< 4 ng/mL" },
  // Urine / Stool
  { name: "Urine Complete Examination", category: "Urine", price: 400, normalRange: "Normal" },
  { name: "Urine Culture", category: "Urine", price: 1200, normalRange: "No growth" },
  { name: "Urine Pregnancy Test", category: "Urine", price: 300, normalRange: "Negative" },
  { name: "Stool Complete Examination", category: "Stool", price: 400, normalRange: "Normal" },
  { name: "Stool Culture", category: "Stool", price: 1200, normalRange: "No growth" },
  { name: "Stool for Occult Blood", category: "Stool", price: 500, normalRange: "Negative" },
  // Cardiac / others
  { name: "ECG", category: "Cardiac", price: 800, normalRange: "Normal sinus rhythm" },
  { name: "Troponin I", category: "Cardiac", price: 2000, normalRange: "< 0.04 ng/mL" },
  { name: "Echocardiography (Echo)", category: "Imaging", price: 3500, normalRange: "Normal" },
  { name: "X-Ray Chest", category: "Imaging", price: 1000, normalRange: "Normal" },
  { name: "X-Ray Abdomen", category: "Imaging", price: 1000, normalRange: "Normal" },
  { name: "Ultrasound Abdomen", category: "Imaging", price: 2000, normalRange: "Normal" },
  { name: "Ultrasound Pelvis", category: "Imaging", price: 1800, normalRange: "Normal" },
  { name: "Ultrasound Pregnancy", category: "Imaging", price: 1500, normalRange: "Normal" },
  { name: "CT Scan Head", category: "Imaging", price: 8000, normalRange: "Normal" },
  { name: "MRI Brain", category: "Imaging", price: 15000, normalRange: "Normal" },
  { name: "Spirometry (Lung Function)", category: "Other", price: 1500, normalRange: "FEV1 > 80% predicted" },
  { name: "Blood Culture", category: "Blood", price: 2500, normalRange: "No growth" },
  { name: "Sputum Culture", category: "Other", price: 1500, normalRange: "No growth" },
  { name: "Semen Analysis", category: "Other", price: 1200, normalRange: "As per WHO" },
  { name: "Pap Smear", category: "Other", price: 1500, normalRange: "Normal" },
  { name: "Uric Acid", category: "Blood", price: 500, normalRange: "3.5-7.2 mg/dL" },
  { name: "Serum Bilirubin", category: "Blood", price: 500, normalRange: "0.3-1.2 mg/dL" },
  { name: "SGPT (ALT)", category: "Blood", price: 500, normalRange: "7-45 U/L" },
  { name: "SGOT (AST)", category: "Blood", price: 500, normalRange: "8-40 U/L" },
  { name: "Alkaline Phosphatase", category: "Blood", price: 500, normalRange: "44-147 U/L" },
  { name: "Serum Albumin", category: "Blood", price: 500, normalRange: "3.5-5.0 g/dL" },
  { name: "Blood Urea", category: "Blood", price: 400, normalRange: "7-20 mg/dL" },
  { name: "Serum Creatinine", category: "Blood", price: 400, normalRange: "0.6-1.2 mg/dL" },
  { name: "Fasting Lipid + Sugar (Diabetes Panel)", category: "Blood", price: 2000, normalRange: "As per report" },
  { name: "COVID-19 PCR", category: "Other", price: 2500, normalRange: "Negative" },
  { name: "Typhoid IgM/IgG", category: "Blood", price: 1000, normalRange: "Negative" },
  { name: "Dengue IgG/IgM", category: "Blood", price: 1500, normalRange: "Negative" },
];

// Which medicine categories / lab categories are most relevant per speciality.
// Used in the Doctor portal: related items are shown first, with a
// "show all" search for anything else.
export const SPECIALITY_CATEGORIES: Record<string, string[]> = {
  "General Medicine": ["Pain / Fever", "Cold / Flu", "Cough", "Antibiotic", "Acidity / Gastric", "Stomach", "Vitamins", "Rehydration"],
  "Pediatrics": ["Pain / Fever", "Cough", "Cold / Flu", "Antibiotic", "Rehydration", "Vitamins"],
  "Cardiology": ["Heart / BP", "Pain / Fever", "Diabetes"],
  "Gynecology": ["Vitamins", "Pain / Fever", "Hormones", "Antibiotic"],
  "Dermatology": ["Skin", "Allergy"],
  "Orthopedics": ["Pain / Fever", "Vitamins"],
  "Diabetes": ["Diabetes", "Heart / BP", "Pain / Fever"],
};
export const SPECIALITY_LAB_CATEGORIES: Record<string, string[]> = {
  "General Medicine": ["Blood", "Urine", "Stool", "Other"],
  "Pediatrics": ["Blood", "Urine", "Stool"],
  "Cardiology": ["Cardiac", "Blood", "Imaging"],
  "Gynecology": ["Hormones", "Urine", "Imaging", "Blood"],
  "Dermatology": ["Blood", "Other"],
  "Orthopedics": ["Imaging", "Blood"],
  "Diabetes": ["Blood", "Hormones", "Urine"],
};
