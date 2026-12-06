// Evaluates whether an entered laboratory result falls inside or outside
// its normal reference range (Pakistani clinical lab formats).

export type LabEvalStatus = "NORMAL" | "LOW" | "HIGH" | "ABNORMAL" | "UNKNOWN";

export interface LabEvaluation {
  status: LabEvalStatus;
  isAbnormal: boolean;
  label: "Normal" | "Low" | "High" | "Abnormal" | "";
}

function normalizeText(s: string): string {
  return String(s || "").trim();
}

function selectGenderBranch(rangeStr: string, gender?: string): string {
  const g = (gender || "").trim().toLowerCase();
  const hasGenderSplit = /male|female|\(m\)|\(f\)/i.test(rangeStr);
  if (!hasGenderSplit) return rangeStr;

  // Split by comma or slash when comparing Male ... , Female ...
  const segments = rangeStr.split(/[,/]/).map((p) => p.trim()).filter(Boolean);
  if (segments.length >= 2) {
    if (g.startsWith("f")) {
      const fem = segments.find((s) => /female|\(f\)/i.test(s));
      if (fem) return fem;
    } else if (g.startsWith("m")) {
      const male = segments.find((s) => /\bmale\b|\(m\)/i.test(s) && !/female/i.test(s));
      if (male) return male;
    }
  }
  return rangeStr;
}

function parseFirstNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  // Avoid treating titers like "1:80" as plain scalar 1
  if (/^\d+\s*:\s*\d+$/.test(cleaned)) return null;
  const match = cleaned.match(/^[-+]?\d+(?:\.\d+)?/);
  if (!match) {
    const anyNum = cleaned.match(/([-+]?\d+(?:\.\d+)?)/);
    return anyNum ? parseFloat(anyNum[1]) : null;
  }
  const n = parseFloat(match[0]);
  return Number.isFinite(n) ? n : null;
}

export function evaluateLabResult(
  resultRaw: string,
  normalRangeRaw: string,
  gender?: string
): LabEvaluation {
  const res = normalizeText(resultRaw);
  const rangeFull = normalizeText(normalRangeRaw);
  if (!res || !rangeFull || res === "—" || res === "-") {
    return { status: "UNKNOWN", isAbnormal: false, label: "" };
  }

  const branch = selectGenderBranch(rangeFull, gender);
  const resLower = res.toLowerCase();
  const branchLower = branch.toLowerCase();

  // Qualitative "Negative" / "Nil" checks (handles "Negative (< 1:80)" too)
  if (/\b(negative|nil|non[- ]?reactive|absent)\b/i.test(branchLower)) {
    // Check titer ratio e.g. 1:160 vs Negative (< 1:80)
    const titerRes = res.match(/1\s*:\s*(\d+)/);
    const titerLimit = branch.match(/<\s*1\s*:\s*(\d+)/);
    if (titerRes && titerLimit) {
      const denomRes = parseInt(titerRes[1], 10);
      const denomLimit = parseInt(titerLimit[1], 10);
      if (denomRes >= denomLimit) {
        return { status: "HIGH", isAbnormal: true, label: "High" };
      }
      return { status: "NORMAL", isAbnormal: false, label: "Normal" };
    }

    if (/^(negative|neg|nil|non[- ]?reactive|none|absent)$/i.test(res)) {
      return { status: "NORMAL", isAbnormal: false, label: "Normal" };
    }
    if (/\b(positive|pos|reactive|detected|present|trace|\++)\b/i.test(resLower) || /^\+/.test(res)) {
      return { status: "ABNORMAL", isAbnormal: true, label: "Abnormal" };
    }
  }

  // Literal qualitative equality e.g. Pale yellow, Clear, Normal, Few
  if (/^(pale\s*yellow|clear|normal|few)$/i.test(branchLower)) {
    if (resLower === branchLower || (branchLower === "few" && /^(few|occasional|0|nil|none)$/i.test(resLower))) {
      return { status: "NORMAL", isAbnormal: false, label: "Normal" };
    }
    return { status: "ABNORMAL", isAbnormal: true, label: "Abnormal" };
  }

  // Strip prefix labels like "Male ", "Female ", "Desirable ", "Up to " for numeric extraction
  const numericVal = parseFirstNumber(res);
  if (numericVal === null) {
    return { status: "UNKNOWN", isAbnormal: false, label: "" };
  }

  const rangeNoCommas = branch.replace(/,/g, "");

  // Case 1: "min - max" or "min – max"
  const betweenMatch = rangeNoCommas.match(/(\d+(?:\.\d+)?)\s*[-–—to]+\s*(\d+(?:\.\d+)?)/i);
  if (betweenMatch) {
    const min = parseFloat(betweenMatch[1]);
    const max = parseFloat(betweenMatch[2]);
    if (Number.isFinite(min) && Number.isFinite(max)) {
      if (numericVal < min) return { status: "LOW", isAbnormal: true, label: "Low" };
      if (numericVal > max) return { status: "HIGH", isAbnormal: true, label: "High" };
      return { status: "NORMAL", isAbnormal: false, label: "Normal" };
    }
  }

  // Case 2: "< 200" or "<= 200" or "Up to 40"
  const upperMatch = rangeNoCommas.match(/(?:<=?|up\s*to)\s*(\d+(?:\.\d+)?)/i);
  if (upperMatch) {
    const max = parseFloat(upperMatch[1]);
    const strictLess = rangeNoCommas.includes("<") && !rangeNoCommas.includes("<=");
    if (Number.isFinite(max)) {
      const over = strictLess ? numericVal >= max : numericVal > max;
      return over
        ? { status: "HIGH", isAbnormal: true, label: "High" }
        : { status: "NORMAL", isAbnormal: false, label: "Normal" };
    }
  }

  // Case 3: "> 40" or ">= 40"
  const lowerMatch = rangeNoCommas.match(/>=?\s*(\d+(?:\.\d+)?)/);
  if (lowerMatch) {
    const min = parseFloat(lowerMatch[1]);
    const strictGreater = rangeNoCommas.includes(">") && !rangeNoCommas.includes(">=");
    if (Number.isFinite(min)) {
      const under = strictGreater ? numericVal <= min : numericVal < min;
      return under
        ? { status: "LOW", isAbnormal: true, label: "Low" }
        : { status: "NORMAL", isAbnormal: false, label: "Normal" };
    }
  }

  return { status: "UNKNOWN", isAbnormal: false, label: "" };
}
