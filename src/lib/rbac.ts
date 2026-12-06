// Centralized server-side Role-Based Access Control (RBAC) for Absar Medical Clinic.
// Never rely solely on hiding UI buttons — every API route and server page checks
// permissions through this module against the live Staff database record.

export type Permission =
  | "PATIENT_REGISTER"
  | "PATIENT_SEARCH_RECEPTION"
  | "PATIENT_SEARCH_CLINICAL"
  | "VISIT_CREATE"
  | "VISIT_FORWARD"
  | "APPOINTMENT_MANAGE"
  | "RECALL_CREATE"
  | "RECALL_MANAGE"
  | "CONSULTATION_WRITE"
  | "PRESCRIPTION_WRITE"
  | "LAB_ORDER_WRITE"
  | "LAB_PROCESS"
  | "LAB_VERIFY"
  | "LAB_CORRECT"
  | "BILLING_VIEW"
  | "BILLING_COLLECT"
  | "BILLING_REFUND"
  | "PHARMACY_DISPENSE"
  | "PHARMACY_INVENTORY"
  | "REPORTS_FINANCIAL"
  | "ADMIN_STAFF"
  | "ADMIN_SETTINGS"
  | "AUDIT_VIEW_ALL";

export type PortalKey =
  | "dashboard"
  | "reception"
  | "doctor"
  | "lab"
  | "billing"
  | "pharmacy"
  | "admin"
  | "reports";

export interface StaffAuthRecord {
  id: number;
  name: string;
  username: string | null;
  role: string;
  department: string;
  photoUrl: string;
  active: boolean;
  canReceptionBilling: boolean;
  canVerifyLab: boolean;
  doctorId: number | null;
}

const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: [
    "PATIENT_REGISTER",
    "PATIENT_SEARCH_RECEPTION",
    "PATIENT_SEARCH_CLINICAL",
    "VISIT_CREATE",
    "VISIT_FORWARD",
    "APPOINTMENT_MANAGE",
    "RECALL_CREATE",
    "RECALL_MANAGE",
    "CONSULTATION_WRITE",
    "PRESCRIPTION_WRITE",
    "LAB_ORDER_WRITE",
    "LAB_PROCESS",
    "LAB_VERIFY",
    "LAB_CORRECT",
    "BILLING_VIEW",
    "BILLING_COLLECT",
    "BILLING_REFUND",
    "PHARMACY_DISPENSE",
    "PHARMACY_INVENTORY",
    "REPORTS_FINANCIAL",
    "ADMIN_STAFF",
    "ADMIN_SETTINGS",
    "AUDIT_VIEW_ALL",
  ],
  RECEPTIONIST: [
    "PATIENT_REGISTER",
    "PATIENT_SEARCH_RECEPTION",
    "VISIT_CREATE",
    "VISIT_FORWARD",
    "APPOINTMENT_MANAGE",
    "RECALL_MANAGE",
    "BILLING_VIEW",
    "BILLING_COLLECT",
    "BILLING_REFUND",
  ],
  DOCTOR: [
    "PATIENT_SEARCH_CLINICAL",
    "CONSULTATION_WRITE",
    "PRESCRIPTION_WRITE",
    "LAB_ORDER_WRITE",
    "LAB_VERIFY",
    "LAB_CORRECT",
    "RECALL_CREATE",
    "BILLING_VIEW",
  ],
  LAB: [
    "LAB_PROCESS",
    "LAB_CORRECT",
  ],
  PHARMACIST: [
    "PHARMACY_DISPENSE",
    "PHARMACY_INVENTORY",
    "BILLING_VIEW",
  ],
  ACCOUNTANT: [
    "BILLING_VIEW",
    "REPORTS_FINANCIAL",
  ],
  NURSE: [
    "PATIENT_SEARCH_RECEPTION",
  ],
  OTHER: [],
};

const RECEPTION_BILLING_BUNDLE: Permission[] = [
  "PATIENT_REGISTER",
  "PATIENT_SEARCH_RECEPTION",
  "VISIT_CREATE",
  "VISIT_FORWARD",
  "APPOINTMENT_MANAGE",
  "RECALL_MANAGE",
  "BILLING_VIEW",
  "BILLING_COLLECT",
];

export function hasPermission(staff: StaffAuthRecord | null | undefined, perm: Permission): boolean {
  if (!staff || !staff.active) return false;
  if (staff.role === "ADMIN") return true;

  const base = ROLE_PERMISSIONS[staff.role] || [];
  if (base.includes(perm)) return true;

  if (staff.canReceptionBilling && RECEPTION_BILLING_BUNDLE.includes(perm)) {
    return true;
  }
  if (staff.role === "LAB" && staff.canVerifyLab && perm === "LAB_VERIFY") {
    return true;
  }
  return false;
}

export function hasAnyPermission(staff: StaffAuthRecord | null | undefined, perms: Permission[]): boolean {
  return perms.some((p) => hasPermission(staff, p));
}

export function canAccessPortal(staff: StaffAuthRecord | null | undefined, portal: PortalKey): boolean {
  if (!staff || !staff.active) return false;
  switch (portal) {
    case "dashboard":
      return true;
    case "reception":
      return hasAnyPermission(staff, ["PATIENT_REGISTER", "VISIT_CREATE", "APPOINTMENT_MANAGE", "RECALL_MANAGE"]);
    case "doctor":
      return hasAnyPermission(staff, ["CONSULTATION_WRITE", "PRESCRIPTION_WRITE", "LAB_ORDER_WRITE"]);
    case "lab":
      return hasAnyPermission(staff, ["LAB_PROCESS", "LAB_VERIFY"]);
    case "billing":
      return hasAnyPermission(staff, ["BILLING_COLLECT", "BILLING_REFUND", "REPORTS_FINANCIAL"]);
    case "pharmacy":
      return hasAnyPermission(staff, ["PHARMACY_DISPENSE", "PHARMACY_INVENTORY"]);
    case "reports":
      return hasAnyPermission(staff, ["REPORTS_FINANCIAL", "AUDIT_VIEW_ALL"]);
    case "admin":
      return staff.role === "ADMIN";
    default:
      return false;
  }
}

export function getDefaultPortalForRole(role: string): string {
  switch (role) {
    case "DOCTOR":
      return "/doctor";
    case "LAB":
      return "/lab";
    case "PHARMACIST":
      return "/pharmacy";
    case "RECEPTIONIST":
      return "/reception";
    case "ACCOUNTANT":
      return "/reports";
    case "ADMIN":
    default:
      return "/dashboard";
  }
}
