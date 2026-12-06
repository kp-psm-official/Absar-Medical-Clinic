// Centralized Patient Visit & Order State Machine for Absar Medical Clinic.
// Keeps full backward compatibility with legacy status values (DOCTOR, LAB, BILLING,
// PHARMACY, COMPLETED, CANCELLED) while supporting granular enterprise states.

export const VISIT_STATUSES = [
  "REGISTERED",
  "CHECKED_IN",
  "WAITING_FOR_DOCTOR",
  "CONSULTATION_IN_PROGRESS",
  "WAITING_FOR_LAB",
  "LAB_PROCESSING",
  "RESULTS_AWAITING_VERIFICATION",
  "RESULTS_RELEASED",
  "AWAITING_DOCTOR_REVIEW",
  "AWAITING_BILLING",
  "PAYMENT_PENDING",
  "PAYMENT_COMPLETED",
  "AWAITING_PHARMACY",
  "PARTIALLY_DISPENSED",
  "MEDICINES_DISPENSED",
  "FOLLOW_UP_REQUIRED",
  "COMPLETED",
  "CANCELLED",
  // Legacy states
  "DOCTOR",
  "LAB",
  "BILLING",
  "PHARMACY",
] as const;

export const DOCTOR_QUEUE_STATUSES = [
  "DOCTOR",
  "WAITING_FOR_DOCTOR",
  "CONSULTATION_IN_PROGRESS",
  "RESULTS_RELEASED",
  "AWAITING_DOCTOR_REVIEW",
  "FOLLOW_UP_REQUIRED",
];

export const DOCTOR_AWAITING_LAB_STATUSES = [
  "LAB",
  "WAITING_FOR_LAB",
  "LAB_PROCESSING",
  "RESULTS_AWAITING_VERIFICATION",
];

export const LAB_QUEUE_STATUSES = [
  "LAB",
  "WAITING_FOR_LAB",
  "LAB_PROCESSING",
  "RESULTS_AWAITING_VERIFICATION",
];

export const BILLING_QUEUE_STATUSES = [
  "BILLING",
  "AWAITING_BILLING",
  "PAYMENT_PENDING",
];

export const PHARMACY_QUEUE_STATUSES = [
  "PHARMACY",
  "PAYMENT_COMPLETED",
  "AWAITING_PHARMACY",
  "PARTIALLY_DISPENSED",
];

export const VISIT_STATUS_LABELS: Record<string, string> = {
  REGISTERED: "Registered",
  CHECKED_IN: "Checked In",
  DOCTOR: "Waiting for Doctor",
  WAITING_FOR_DOCTOR: "Waiting for Doctor",
  CONSULTATION_IN_PROGRESS: "Consultation in Progress",
  LAB: "Waiting for Laboratory",
  WAITING_FOR_LAB: "Waiting for Laboratory",
  LAB_PROCESSING: "Laboratory Processing",
  RESULTS_AWAITING_VERIFICATION: "Results Awaiting Verification",
  RESULTS_RELEASED: "Results Released",
  AWAITING_DOCTOR_REVIEW: "Awaiting Doctor Review",
  BILLING: "Awaiting Billing",
  AWAITING_BILLING: "Awaiting Billing",
  PAYMENT_PENDING: "Payment Pending",
  PAYMENT_COMPLETED: "Payment Completed",
  PHARMACY: "Awaiting Pharmacy",
  AWAITING_PHARMACY: "Awaiting Pharmacy",
  PARTIALLY_DISPENSED: "Partially Dispensed",
  MEDICINES_DISPENSED: "Medicines Dispensed",
  FOLLOW_UP_REQUIRED: "Follow-up Required",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function visitStatusLabel(status: string): string {
  return VISIT_STATUS_LABELS[status] || status;
}

export function visitStatusBadgeClass(status: string): string {
  if (status === "COMPLETED" || status === "MEDICINES_DISPENSED") {
    return "bg-emerald-100 text-emerald-900";
  }
  if (status === "CANCELLED" || status === "REJECTED") {
    return "bg-red-100 text-red-900";
  }
  if (
    status === "RESULTS_RELEASED" ||
    status === "AWAITING_DOCTOR_REVIEW" ||
    status === "PAYMENT_COMPLETED"
  ) {
    return "bg-sky-100 text-sky-900";
  }
  return "bg-amber-100 text-amber-900";
}

export function isVisitClosed(status: string): boolean {
  return status === "COMPLETED" || status === "CANCELLED";
}

export const LAB_ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Ordered",
  ORDERED: "Ordered",
  SAMPLE_COLLECTED: "Sample Collected",
  PROCESSING: "Processing",
  AWAITING_VERIFICATION: "Awaiting Verification",
  VERIFIED: "Verified",
  RELEASED: "Released",
  COMPLETED: "Released",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export const RECALL_STATUS_LABELS: Record<string, string> = {
  RECALL_REQUESTED: "Recall Requested",
  RECEPTION_NOTIFIED: "Reception Notified",
  PATIENT_CONTACTED: "Patient Contacted",
  APPOINTMENT_SCHEDULED: "Appointment Scheduled",
  PATIENT_ARRIVED: "Patient Arrived",
  COMPLETED: "Follow-up Completed",
  CANCELLED: "Cancelled",
};
