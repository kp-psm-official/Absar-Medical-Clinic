// Kochoo (Staff Muse) & Pochoo (Patient Muse) configuration, weighted autonomous
// scheduler (2,000–3,000 ms interval), workflow event mappings, speech lines, and sound chimes.
// Strictly non-clinical: never reads or exposes any patient identity or clinical details.

import {
  ANIMATION_BY_ID,
  ANIMATIONS_INVENTORY,
  getFunAnimations,
  getWorkAnimationsForPortal,
  type AnimDefinition,
} from "@/lib/kochoo-pochoo-animations";

export type MusePortal =
  | "reception"
  | "doctor"
  | "lab"
  | "pharmacy"
  | "billing"
  | "reports"
  | "admin"
  | "dashboard"
  | "welcome";

export const IDLE_EXPRESSION_IDS = ["002", "007", "019", "021", "022", "046", "087", "089", "090"];

export const KOCHOO_MESSAGES: string[] = [
  "Assalamu Alaikum! 😄",
  "Pochoo, wake up!",
  "Let's get to work!",
  "Hehe! Got you!",
  "Look at my topi!",
  "Come on, Pochoo!",
  "Mission accomplished!",
  "Back to work!",
];

export const POCHOO_MESSAGES: string[] = [
  "Wait for me!",
  "I'm still sleepy!",
  "What happened?!",
  "Kochooooo!",
  "Okay, okay!",
  "I'm ready now!",
  "That was funny!",
  "Let's go!",
];

/**
 * "Visit Story" — one full clinic visit told with Kochoo & Pochoo, in order.
 * Kochoo (staff) stays working at the desk; Pochoo (patient) teases and chases
 * him; Kochoo gives a clear order; Pochoo obeys it and both return to work.
 * Each step reuses an existing animation by id, played for its full duration.
 */
export interface VisitStoryStep {
  animId: string;
  label: string;
  kochooLine?: string;
  pochooLine?: string;
}

export const VISIT_STORY_STEPS: VisitStoryStep[] = [
  { animId: "031", label: "Kochoo reviews the patient chart", kochooLine: "Let me check your chart first." },
  { animId: "095", label: "Pochoo wants attention", pochooLine: "Doctor, doctor! Look at me — I'm right here! Hehe!" },
  { animId: "096", label: "Pochoo taps Kochoo's shoulder", pochooLine: "Kochooooo!" },
  { animId: "097", label: "Kochoo turns around, surprised", kochooLine: "Arrey! One moment, Pochoo." },
  { animId: "080", label: "Pochoo runs off, Kochoo follows", pochooLine: "Catch me if you can! Hehe!", kochooLine: "Come back here!" },
  { animId: "013", label: "Kochoo gives the order", kochooLine: "Please sit on the exam chair and wait." },
  { animId: "046", label: "Kochoo nods warmly", kochooLine: "Good — just like that." },
  { animId: "100", label: "Pochoo obeys and both return to work", pochooLine: "Okay okay, fine! You win, Doctor!", kochooLine: "Now we can begin." },
];

export interface MusePortalConfig {
  title: string;
  workBaseLabel: string;
  funBaseLabel: string;
  roleMessages: string[];
}

export const MUSE_PORTAL_CONFIG: Record<MusePortal, MusePortalConfig> = {
  reception: {
    title: "Kochoo & Pochoo — Reception",
    workBaseLabel: "Work Base: Reception Desk & Waiting Chair",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: [
      "Assalamu Alaikum! 😄",
      "Let's welcome the next patient!",
      "Let's get to work!",
      "Pochoo, wake up!",
    ],
  },
  doctor: {
    title: "Dr. Kochoo & Pochoo — Consultation",
    workBaseLabel: "Work Base: Medical Desk & Exam Chair",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: [
      "Assalamu Alaikum! 😄",
      "Let's get to work!",
      "Mission accomplished!",
      "Come on, Pochoo!",
    ],
  },
  lab: {
    title: "Kochoo & Pochoo — Laboratory",
    workBaseLabel: "Work Base: Lab Bench, Microscope & Waiting Chair",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: [
      "Let's keep results organized!",
      "Look at my topi!",
      "Mission accomplished!",
      "Back to work!",
    ],
  },
  pharmacy: {
    title: "Kochoo & Pochoo — Pharmacy",
    workBaseLabel: "Work Base: Pharmacy Counter, Shelves & Waiting Chair",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: [
      "Let's get to work!",
      "Mission accomplished!",
      "Come on, Pochoo!",
      "Back to work!",
    ],
  },
  billing: {
    title: "Kochoo & Pochoo — Billing Counter",
    workBaseLabel: "Work Base: Billing Desk & Waiting Chair",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: ["Mission accomplished!", "Back to work!", "Assalamu Alaikum! 😄"],
  },
  reports: {
    title: "Kochoo & Pochoo — Reports & Audit",
    workBaseLabel: "Work Base: Audit Desk",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: ["Mission accomplished!", "Let's get to work!"],
  },
  admin: {
    title: "Kochoo & Pochoo — Admin",
    workBaseLabel: "Work Base: Operations Desk",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: ["Let's get to work!", "Look at my topi!", "Mission accomplished!"],
  },
  dashboard: {
    title: "Kochoo & Pochoo — Clinic Stage",
    workBaseLabel: "Work Base: Front Station",
    funBaseLabel: "Fun Base: Play Platform",
    roleMessages: ["Assalamu Alaikum! 😄", "Let's get to work!", "Pochoo, wake up!"],
  },
  welcome: {
    title: "Meet Kochoo & Pochoo",
    workBaseLabel: "Work Base",
    funBaseLabel: "Fun Base",
    roleMessages: ["Assalamu Alaikum! 😄", "Tap or double-tap us!"],
  },
};

export interface MusePreferences {
  soundEnabled: boolean; // Muted by default
  animationsEnabled: boolean;
  drawerOpen: boolean;
}

export const DEFAULT_MUSE_PREFS: MusePreferences = {
  soundEnabled: false,
  animationsEnabled: true,
  drawerOpen: false,
};

export const MUSE_STORAGE_KEY = "amc-kp-stage-prefs-v4";

/**
 * Weighted autonomous selector (65% role work, 25% fun/duo, 10% idle expressions).
 * Never picks the exact same ID consecutively and avoids recent repeats.
 */
export function pickNextAutonomousAnimation(
  portal: MusePortal,
  lastId: string,
  recentIds: string[]
): AnimDefinition {
  const workPool = getWorkAnimationsForPortal(portal);
  const funPool = getFunAnimations();
  const idlePool = IDLE_EXPRESSION_IDS.map((id) => ANIMATION_BY_ID[id]).filter(Boolean);

  const roll = Math.random();
  let candidatePool = roll < 0.65 ? workPool : roll < 0.90 ? funPool : idlePool;
  if (candidatePool.length === 0) candidatePool = ANIMATIONS_INVENTORY;

  const nonRecent = candidatePool.filter((a) => a.id !== lastId && !recentIds.includes(a.id));
  const nonConsecutive = candidatePool.filter((a) => a.id !== lastId);
  const finalPool =
    nonRecent.length > 0 ? nonRecent : nonConsecutive.length > 0 ? nonConsecutive : candidatePool;

  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function playMuseChime(animId: string, soundEnabled: boolean) {
  if (!soundEnabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const def = ANIMATION_BY_ID[animId];
    const notes =
      def?.kochooState === "Celebrating" || def?.isFun
        ? [523.25, 659.25, 783.99, 1046.5]
        : [523.25, 659.25];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.04, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.25);
    });

    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    /* ignore audio errors */
  }
}

export interface WorkflowEventSignal {
  key: string;
  animId: string;
  kochooLine: string;
  pochooLine?: string;
}

export function detectWorkflowEventFromQuery(
  portal: MusePortal,
  params: URLSearchParams
): WorkflowEventSignal | null {
  if (portal === "reception") {
    if (params.get("visitStarted")) {
      return {
        key: `rec-visit-${params.get("visitStarted")}`,
        animId: "013",
        kochooLine: "Let's get to work!",
        pochooLine: "I'm ready now!",
      };
    }
    if (params.get("patient") && !params.get("duplicate")) {
      return {
        key: `rec-pat-${params.get("patient")}`,
        animId: "023",
        kochooLine: "Mission accomplished!",
        pochooLine: "Assalamu Alaikum! 😄",
      };
    }
    if (params.get("merged")) {
      return {
        key: `rec-merge-${params.get("merged")}`,
        animId: "024",
        kochooLine: "Mission accomplished!",
      };
    }
  }

  if (portal === "doctor") {
    if (params.get("saved")) {
      return {
        key: "doc-saved",
        animId: "048",
        kochooLine: "Mission accomplished!",
        pochooLine: "Okay, okay!",
      };
    }
    if (params.get("sentToBilling")) {
      return {
        key: "doc-billing",
        animId: "049",
        kochooLine: "Back to work!",
        pochooLine: "Let's go!",
      };
    }
    if (params.get("recallCreated")) {
      return {
        key: "doc-recall",
        animId: "046",
        kochooLine: "Come on, Pochoo!",
      };
    }
  }

  if (portal === "lab") {
    if (params.get("released")) {
      return {
        key: "lab-rel",
        animId: "062",
        kochooLine: "Mission accomplished!",
        pochooLine: "I'm ready now!",
      };
    }
    if (params.get("corrected")) {
      return {
        key: "lab-corr",
        animId: "058",
        kochooLine: "Back to work!",
      };
    }
  }

  if (portal === "pharmacy") {
    if (params.get("dispensed")) {
      return {
        key: "pharm-disp",
        animId: "074",
        kochooLine: "Mission accomplished!",
        pochooLine: "Let's go!",
      };
    }
    if (params.get("flagged")) {
      return {
        key: "pharm-flag",
        animId: "070",
        kochooLine: "Let's get to work!",
      };
    }
    if (params.get("medSaved")) {
      return {
        key: `pharm-med-${params.get("medSaved")}`,
        animId: "075",
        kochooLine: "Back to work!",
      };
    }
  }

  if (portal === "billing") {
    if (params.get("paid") || params.get("directPaid")) {
      return {
        key: `bill-paid-${params.get("directPaid") || "1"}`,
        animId: "094",
        kochooLine: "Mission accomplished!",
        pochooLine: "Let's go!",
      };
    }
  }

  return null;
}
