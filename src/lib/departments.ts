// Department catalogue for Absar Medical Clinic (AMC), Rustam, Mardan.
// Single source of truth for the six departments shown on the homepage
// and in the appointment booking form. Availability is NOT stored here:
// it lives in ClinicSetting key "departmentStatus" (a JSON object
// mapping department name -> status), so Admin can change it from the
// Admin portal without a deploy and without a database schema change.
//
// Facts: Gynecology is NOT operational yet (COMING_SOON by default).
// General Medicine is the existing operational service. Pediatrics,
// Cardiology, Laboratory and Pharmacy availability is not verified —
// no specialist names or availability are claimed here.

export type DepartmentStatus = "ACTIVE" | "COMING_SOON" | "TEMPORARILY_UNAVAILABLE";

// MEDICAL departments are doctor departments (bookable when ACTIVE).
// SERVICE departments (Laboratory, Pharmacy) are clinic services with
// no doctor booking.
export type DepartmentKind = "MEDICAL" | "SERVICE";

export interface Department {
  name: string;
  description: string;
  kind: DepartmentKind;
}

export const DEPARTMENTS: Department[] = [
  {
    name: "General Medicine",
    description: "General medical consultations and primary healthcare services for patients.",
    kind: "MEDICAL",
  },
  {
    name: "Pediatrics",
    description: "Healthcare services focused on children's medical needs.",
    kind: "MEDICAL",
  },
  {
    name: "Cardiology",
    description: "Cardiovascular assessment and related medical services, subject to specialist availability.",
    kind: "MEDICAL",
  },
  {
    name: "Gynecology",
    description:
      "Absar Medical Clinic is preparing to introduce dedicated gynecology services to support women's healthcare needs in Tehsil Rustam and surrounding communities. Further details regarding specialist availability and appointment scheduling will be announced soon.",
    kind: "MEDICAL",
  },
  {
    name: "Diagnostic Laboratory",
    description: "Diagnostic laboratory services to support medical assessment and patient care.",
    kind: "SERVICE",
  },
  {
    name: "In-House Pharmacy",
    description: "An in-house pharmacy providing access to available medicines and essential pharmaceutical products.",
    kind: "SERVICE",
  },
];

export const DEPARTMENT_NAMES: string[] = DEPARTMENTS.map((d) => d.name);

// Defaults when no "departmentStatus" setting exists yet, or when a
// stored value is missing/invalid: Gynecology is COMING_SOON, every
// other department is ACTIVE.
export const DEFAULT_DEPARTMENT_STATUSES: Record<string, DepartmentStatus> = {
  "General Medicine": "ACTIVE",
  Pediatrics: "ACTIVE",
  Cardiology: "ACTIVE",
  Gynecology: "COMING_SOON",
  "Diagnostic Laboratory": "ACTIVE",
  "In-House Pharmacy": "ACTIVE",
};

// Read the "departmentStatus" ClinicSetting and return the status of
// every department, with the defaults above for anything not stored.
// Accepts either the ClinicSetting rows (as returned by
// prisma.clinicSetting.findMany()) or a plain key/value record.
export function getDepartmentStatuses(
  settings: { key: string; value: string }[] | Record<string, string> | null | undefined,
): Record<string, DepartmentStatus> {
  let raw = "";
  if (Array.isArray(settings)) {
    raw = settings.find((s) => s.key === "departmentStatus")?.value || "";
  } else if (settings) {
    raw = settings["departmentStatus"] || "";
  }
  let stored: Record<string, string> = {};
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        stored = parsed as Record<string, string>;
      }
    } catch {
      stored = {};
    }
  }
  const out: Record<string, DepartmentStatus> = {};
  for (const d of DEPARTMENTS) {
    const v = stored[d.name];
    out[d.name] =
      v === "ACTIVE" || v === "COMING_SOON" || v === "TEMPORARILY_UNAVAILABLE"
        ? v
        : DEFAULT_DEPARTMENT_STATUSES[d.name];
  }
  return out;
}

// Status of one department (by name), with the same defaults. A
// department name that is not one of the six (e.g. a doctor's free-text
// department) is treated as ACTIVE unless stored otherwise.
export function getDepartmentStatus(
  name: string,
  statuses: Record<string, DepartmentStatus>,
): DepartmentStatus {
  return statuses[name] || DEFAULT_DEPARTMENT_STATUSES[name] || "ACTIVE";
}

// Only ACTIVE departments can be booked.
export function isBookable(status: DepartmentStatus | undefined): boolean {
  return status === "ACTIVE";
}
