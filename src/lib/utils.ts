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

export const STAGES = [
  { key: "DOCTOR", label: "Doctor" },
  { key: "LAB", label: "Laboratory" },
  { key: "BILLING", label: "Billing" },
  { key: "PHARMACY", label: "Pharmacy" },
  { key: "COMPLETED", label: "Completed" },
];
