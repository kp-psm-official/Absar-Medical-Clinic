export interface PatientIdentityInput {
  name?: string;
  fatherName?: string;
  cnic?: string;
  phone?: string;
}

export function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0092") && digits.length >= 13) return `0${digits.slice(4)}`;
  if (digits.startsWith("92") && digits.length === 12) return `0${digits.slice(2)}`;
  if (digits.startsWith("3") && digits.length === 10) return `0${digits}`;
  return digits;
}

export function normalizeCnic(raw: string): string {
  return String(raw || "").replace(/[^0-9]/g, "");
}

export function normalizePersonName(raw: string): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Returns true when two patient records represent the exact same individual:
 * 1) Same non-empty normalized CNIC (>= 9 digits), OR
 * 2) Same non-empty normalized Phone (>= 7 digits) AND same normalized Name,
 *    provided both records do not explicitly list conflicting father names.
 */
export function isSameIdentityPatient(
  a: PatientIdentityInput,
  b: PatientIdentityInput
): boolean {
  const cnicA = normalizeCnic(a.cnic || "");
  const cnicB = normalizeCnic(b.cnic || "");
  if (cnicA.length >= 9 && cnicB.length >= 9 && cnicA === cnicB) {
    return true;
  }

  const phoneA = normalizePhone(a.phone || "");
  const phoneB = normalizePhone(b.phone || "");
  const nameA = normalizePersonName(a.name || "");
  const nameB = normalizePersonName(b.name || "");

  if (phoneA.length >= 7 && phoneB.length >= 7 && phoneA === phoneB && nameA && nameA === nameB) {
    const fatherA = normalizePersonName(a.fatherName || "");
    const fatherB = normalizePersonName(b.fatherName || "");
    if (fatherA && fatherB && fatherA !== fatherB) {
      return false;
    }
    return true;
  }

  return false;
}
