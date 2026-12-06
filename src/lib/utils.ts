export function pkr(n: number): string {
  return "Rs " + Number(n || 0).toLocaleString("en-PK");
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
];

export const PAYMENT_METHODS = ["Cash", "JazzCash", "EasyPaisa", "Card"];

export const STAFF_ROLES = [
  "ADMIN",
  "RECEPTIONIST",
  "DOCTOR",
  "LAB",
  "PHARMACIST",
  "ACCOUNTANT",
  "NURSE",
  "OTHER",
];

// QR code for a receipt (public QR generator, no key needed).
export function qrUrl(text: string): string {
  return "https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=" + encodeURIComponent(text);
}
export function receiptVerifyText(kind: string, id: number, total: number): string {
  return `AMC Receipt ${kind}-${id} - Total Rs ${total} - ABSAR MEDICAL CLINIC - Verify at absar-medical-clinic.vercel.app`;
}

export const STAGES = [
  { key: "DOCTOR", label: "Doctor" },
  { key: "LAB", label: "Laboratory" },
  { key: "BILLING", label: "Billing" },
  { key: "PHARMACY", label: "Pharmacy" },
  { key: "COMPLETED", label: "Completed" },
];
