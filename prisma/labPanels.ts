// Pakistani-standard lab test parameters.
// Each test that is made of several measurements lists ALL of them
// here with their normal range (adult reference values used in
// Pakistani laboratories). The result for every parameter is left
// BLANK for lab staff to enter on each order; the printed report
// shows parameter, result, unit and normal range.
//
// The seed copies these panels into the LabTestParameter table for
// every matching LabTest (matched by name, case-insensitive, using
// the keys below), so the admin can edit them later from the
// database / Admin portal. Tests not listed here get a single
// parameter from the test's own normalRange.

export type LabParam = { name: string; unit: string; range: string };

export const LAB_PARAMETERS: Record<string, LabParam[]> = {
  // Complete Blood Count — the most common test in Pakistan.
  "Complete Blood Count (CBC)": [
    { name: "Haemoglobin", unit: "g/dL", range: "Male 13.5–17.5, Female 12.0–15.5" },
    { name: "Total Leukocyte Count (WBC)", unit: "/µL", range: "4,000 – 11,000" },
    { name: "Red Blood Cell Count (RBC)", unit: "million/µL", range: "Male 4.5–5.9, Female 4.0–5.2" },
    { name: "Platelet Count", unit: "/µL", range: "150,000 – 400,000" },
    { name: "Haematocrit (PCV)", unit: "%", range: "Male 38–50, Female 34–44" },
    { name: "MCV", unit: "fL", range: "80 – 100" },
    { name: "MCH", unit: "pg", range: "27 – 33" },
    { name: "MCHC", unit: "g/dL", range: "32 – 36" },
    { name: "RDW", unit: "%", range: "11.5 – 14.5" },
    { name: "Neutrophils", unit: "%", range: "40 – 75" },
    { name: "Lymphocytes", unit: "%", range: "20 – 45" },
    { name: "Monocytes", unit: "%", range: "2 – 10" },
    { name: "Eosinophils", unit: "%", range: "1 – 6" },
    { name: "Basophils", unit: "%", range: "0 – 1" },
  ],
  "Liver Function Test (LFT)": [
    { name: "Total Bilirubin", unit: "mg/dL", range: "0.2 – 1.2" },
    { name: "Direct Bilirubin", unit: "mg/dL", range: "0.0 – 0.3" },
    { name: "Indirect Bilirubin", unit: "mg/dL", range: "0.1 – 0.9" },
    { name: "ALT (SGPT)", unit: "U/L", range: "Up to 40" },
    { name: "AST (SGOT)", unit: "U/L", range: "Up to 40" },
    { name: "Alkaline Phosphatase (ALP)", unit: "U/L", range: "40 – 129" },
    { name: "Total Protein", unit: "g/dL", range: "6.0 – 8.3" },
    { name: "Albumin", unit: "g/dL", range: "3.5 – 5.0" },
    { name: "Globulin", unit: "g/dL", range: "2.0 – 3.5" },
    { name: "A/G Ratio", unit: "", range: "1.0 – 2.0" },
  ],
  "Lipid Profile": [
    { name: "Total Cholesterol", unit: "mg/dL", range: "Desirable < 200" },
    { name: "Triglycerides", unit: "mg/dL", range: "Normal < 150" },
    { name: "HDL Cholesterol", unit: "mg/dL", range: "Male > 40, Female > 50" },
    { name: "LDL Cholesterol", unit: "mg/dL", range: "Optimal < 100" },
    { name: "VLDL Cholesterol", unit: "mg/dL", range: "5 – 40" },
    { name: "Cholesterol / HDL Ratio", unit: "", range: "< 5.0" },
  ],
  "Kidney Function Test (KFT)": [
    { name: "Urea", unit: "mg/dL", range: "15 – 45" },
    { name: "Creatinine", unit: "mg/dL", range: "Male 0.7–1.3, Female 0.6–1.1" },
    { name: "Uric Acid", unit: "mg/dL", range: "Male 3.5–7.2, Female 2.6–6.0" },
    { name: "Sodium", unit: "mmol/L", range: "135 – 145" },
    { name: "Potassium", unit: "mmol/L", range: "3.5 – 5.0" },
    { name: "Calcium", unit: "mg/dL", range: "8.5 – 10.5" },
    { name: "BUN", unit: "mg/dL", range: "7 – 20" },
  ],
  "Urine Complete Examination": [
    { name: "Colour", unit: "", range: "Pale yellow" },
    { name: "Appearance", unit: "", range: "Clear" },
    { name: "pH", unit: "", range: "4.5 – 8.0" },
    { name: "Specific Gravity", unit: "", range: "1.005 – 1.030" },
    { name: "Protein", unit: "", range: "Negative" },
    { name: "Glucose", unit: "", range: "Negative" },
    { name: "Ketones", unit: "", range: "Negative" },
    { name: "Blood", unit: "", range: "Negative" },
    { name: "Bilirubin", unit: "", range: "Negative" },
    { name: "Urobilinogen", unit: "", range: "Normal" },
    { name: "Pus Cells", unit: "/HPF", range: "0 – 5" },
    { name: "Red Blood Cells", unit: "/HPF", range: "0 – 2" },
    { name: "Epithelial Cells", unit: "/HPF", range: "Few" },
    { name: "Casts", unit: "", range: "Nil" },
    { name: "Crystals", unit: "", range: "Nil" },
  ],
  "Thyroid Profile (TFT)": [
    { name: "TSH", unit: "µIU/mL", range: "0.4 – 4.0" },
    { name: "Free T3", unit: "pg/mL", range: "2.0 – 4.4" },
    { name: "Free T4", unit: "ng/dL", range: "0.8 – 1.8" },
  ],
  "Serum Electrolytes": [
    { name: "Sodium", unit: "mmol/L", range: "135 – 145" },
    { name: "Potassium", unit: "mmol/L", range: "3.5 – 5.0" },
    { name: "Chloride", unit: "mmol/L", range: "98 – 107" },
    { name: "Bicarbonate", unit: "mmol/L", range: "22 – 28" },
  ],
  "Blood Sugar (Fasting)": [
    { name: "Fasting Blood Sugar", unit: "mg/dL", range: "70 – 99" },
  ],
  "Blood Sugar (Random)": [
    { name: "Random Blood Sugar", unit: "mg/dL", range: "70 – 140" },
  ],
  "HbA1c": [
    { name: "HbA1c", unit: "%", range: "Non-diabetic 4.0 – 5.6" },
  ],
  "Hepatitis B Surface Antigen (HBsAg)": [
    { name: "HBsAg", unit: "", range: "Negative" },
  ],
  "Hepatitis C Antibody (Anti-HCV)": [
    { name: "Anti-HCV", unit: "", range: "Negative" },
  ],
  "Dengue NS1 Antigen": [
    { name: "Dengue NS1 Antigen", unit: "", range: "Negative" },
  ],
  "Widal Test": [
    { name: "S. Typhi O", unit: "", range: "Negative (< 1:80)" },
    { name: "S. Typhi H", unit: "", range: "Negative (< 1:80)" },
    { name: "S. Paratyphi AH", unit: "", range: "Negative (< 1:80)" },
    { name: "S. Paratyphi BH", unit: "", range: "Negative (< 1:80)" },
  ],
  "ESR": [
    { name: "ESR", unit: "mm/hr", range: "Male 0–15, Female 0–20" },
  ],
  "Urine Pregnancy Test": [
    { name: "Urine Pregnancy Test", unit: "", range: "Negative" },
  ],
};

// Match a test name to its parameter panel. Exact match first, then
// a contains-match (so "CBC" or "Complete Blood Count" both work),
// then a single-parameter fallback built from the test's normalRange.
export function paramsForTest(testName: string, fallbackRange = ""): LabParam[] {
  const key = (testName || "").trim().toLowerCase();
  for (const [name, params] of Object.entries(LAB_PARAMETERS)) {
    if (name.toLowerCase() === key) return params;
  }
  for (const [name, params] of Object.entries(LAB_PARAMETERS)) {
    const short = name.toLowerCase();
    if (short.includes(key) || (key.length >= 3 && key.includes(short.split(" (")[0]))) return params;
  }
  if (testName.toLowerCase().includes("cbc")) return LAB_PARAMETERS["Complete Blood Count (CBC)"];
  return [{ name: testName, unit: "", range: fallbackRange }];
}

// Map a generic (formula) name to the AMC medicine category used for
// doctor speciality filtering. Used when importing the DRAP price
// list so each medicine lands in a sensible category.
const GENERIC_KEYWORDS: [RegExp, string][] = [
  [/amox|clavulan|cephal|cef|azithro|cipro|levo|metro|doxy|erythro|clarithro|gentamicin|vancomycin|clindamycin|norfloxacin|ofloxacin|moxifloxacin|nitrofurantoin|linezolid|meropenem|imipenem|piperacillin|tazobactam|sulbactam/i, "Antibiotics"],
  [/paracetamol|acetaminophen|ibuprofen|diclofenac|mefenamic|naproxen|meloxicam|celecoxib|etoricoxib|tramadol|ketorolac|piroxicam|indomethacin/i, "Pain Relief"],
  [/omeprazole|esomeprazole|pantoprazole|rabeprazole|lansoprazole|ranitidine|famotidine|antacid|aluminium hydroxide|magnesium hydroxide|domperidone|metoclopramide|ondansetron|hyoscine|dicyclomine/i, "Digestive"],
  [/cetirizine|loratadine|fexofenadine|desloratadine|chlorpheniramine|diphenhydramine|hydroxyzine|levocetirizine|montelukast/i, "Allergy & Cold"],
  [/salbutamol|budesonide|fluticasone|beclomethasone|theophylline|ipratropium|formoterol|salmeterol|terbutaline/i, "Respiratory"],
  [/amlodipine|atenolol|losartan|valsartan|enalapril|lisinopril|ramipril|bisoprolol|metoprolol|carvedilol|hydrochlorothiazide|furosemide|spironolactone|atorvastatin|rosuvastatin|simvastatin|clopidogrel|aspirin|warfarin|rivaroxaban|apixaban|diltiazem|verapamil|nifedipine|telmisartan|olmesartan|irbesartan|candesartan|perindopril|nebivolol|indapamide|chlorthalidone|isosorbide|glyceryl trinitrate|digoxin/i, "Cardiac"],
  [/metformin|glimepiride|glibenclamide|gliclazide|sitagliptin|vildagliptin|empagliflozin|dapagliflozin|insulin|glipizide|pioglitazone/i, "Diabetes"],
  [/levothyroxine|thyroxine|carbimazole|methimazole|prednisolone|dexamethasone|hydrocortisone|betamethasone|methylprednisolone/i, "Endocrine"],
  [/fluoxetine|sertraline|escitalopram|amitriptyline|alprazolam|clonazepam|diazepam|lorazepam|risperidone|olanzapine|quetiapine|haloperidol|pregabalin|gabapentin|carbamazepine|sodium valproate|levetiracetam|phenytoin|lamotrigine/i, "Neurology & Psychiatry"],
  [/calcium|vitamin d|cholecalciferol|ferrous|iron|folic acid|zinc|multivitamin|vitamin b|vitamin c|ascorbic|cyanocobalamin|thiamine|pyridoxine/i, "Vitamins & Supplements"],
  [/clotrimazole|miconazole|fluconazole|itraconazole|terbinafine|ketoconazole|nystatin/i, "Antifungal"],
  [/albendazole|mebendazole|ivermectin|artemether|lumefantrine|chloroquine|hydroxychloroquine/i, "Antiparasitic"],
  [/acyclovir|valacyclovir|oseltamivir|sofosbuvir|tenofovir|entecavir/i, "Antiviral"],
  [/betamethasone|clobetasol|mometasone|hydrocortisone|calamine|permethrin|fusidic acid|mupirocin|silver sulfadiazine/i, "Skin"],
  [/timolol|latanoprost|tobramycin|ciprofloxacin.*eye|chloramphenicol.*eye|artificial tears|carboxymethylcellulose/i, "Eye & Ear"],
  [/contraceptive|levonorgestrel|ethinyl|norethisterone|misoprostol|mifepristone|clomiphene|progesterone|estradiol/i, "Women's Health"],
  [/tamsulosin|finasteride|sildenafil|tadalafil/i, "Men's Health"],
];

export function categoryForGeneric(generic: string): string {
  const g = (generic || "").trim();
  for (const [re, cat] of GENERIC_KEYWORDS) if (re.test(g)) return cat;
  return "General";
}
