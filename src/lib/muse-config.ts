// Role-based configuration, Staff Muse + Tired Waiting Patient reactions,
// zero-dependency Web Audio chimes, and workflow event signals.
// Strictly non-clinical: never reads or exposes any patient identity or clinical records.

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

export type MuseReactionId =
  | "idle"
  | "happy-dance"
  | "wave"
  | "blink-smile"
  | "laugh"
  | "surprised"
  | "thinking"
  | "adjust-topi"
  | "celebrate"
  | "thumbs-up"
  | "heart"
  | "encourage";

export type PatientReactionId =
  | "waiting"
  | "look-up-wave"
  | "gentle-smile"
  | "shy-thanks";

export interface MuseReactionDef {
  id: Exclude<MuseReactionId, "idle">;
  label: string;
  badge: string;
}

export interface PatientReactionDef {
  id: Exclude<PatientReactionId, "waiting">;
  label: string;
  message: string;
}

export const STAFF_MUSE_REACTIONS: MuseReactionDef[] = [
  { id: "happy-dance", label: "Happy Dance", badge: "♪" },
  { id: "wave", label: "Warm Wave", badge: "👋" },
  { id: "laugh", label: "Laughing", badge: "😄" },
  { id: "thumbs-up", label: "Thumbs-Up", badge: "👍" },
  { id: "adjust-topi", label: "Adjust Topi", badge: "✦" },
  { id: "surprised", label: "Surprised", badge: "!" },
  { id: "celebrate", label: "Celebrate", badge: "★" },
  { id: "heart", label: "Kind Heart", badge: "♥" },
  { id: "encourage", label: "Cheer On", badge: "✨" },
];

// Kept for existing unit tests compatibility
export const MUSE_REACTIONS = STAFF_MUSE_REACTIONS;

export const PATIENT_REACTIONS: PatientReactionDef[] = [
  {
    id: "look-up-wave",
    label: "Friendly Wave",
    message: "Assalam-o-Alaikum! Waiting politely for my turn.",
  },
  {
    id: "gentle-smile",
    label: "Gentle Smile",
    message: "Thank you for taking good care of everyone today.",
  },
  {
    id: "shy-thanks",
    label: "Thankful Nod",
    message: "JazakAllah khair! Feeling hopeful and relieved already.",
  },
];

export const GENERAL_MUSE_MESSAGES: string[] = [
  "Hello! Ready to make someone's day?",
  "You're doing great!",
  "Let's keep things moving!",
  "One patient at a time. We've got this!",
  "Excellent work!",
  "Time for a tiny smile!",
  "You're the star of this shift!",
];

export interface MusePortalConfig {
  title: string;
  roleTitle: string;
  idleActivities: string[];
  roleMessages: string[];
}

export const MUSE_PORTAL_CONFIG: Record<MusePortal, MusePortalConfig> = {
  reception: {
    title: "Receptionist Muse & Patient",
    roleTitle: "Front Desk",
    idleActivities: [
      "Muse working on laptop · Patient waiting calmly…",
      "Checking registration & welcoming waiting patients…",
    ],
    roleMessages: [
      "Another patient registered! Great work!",
      "Let's welcome the next patient!",
      "Desk ready and waiting queue organized cleanly!",
    ],
  },
  doctor: {
    title: "Doctor Muse & Patient",
    roleTitle: "Consultation",
    idleActivities: [
      "Doctor Muse checking heartbeat & chart · Patient seated…",
      "Preparing prescriptions neatly while patient waits calmly…",
    ],
    roleMessages: [
      "Ready for the next consultation?",
      "Prescription reviewed!",
      "Calm reassurance & careful listening make every visit better!",
    ],
  },
  lab: {
    title: "Lab Muse & Patient",
    roleTitle: "Diagnostics",
    idleActivities: [
      "Lab Muse using microscope & analyzer · Patient waiting…",
      "Organizing sample tubes & typing calibrated results…",
    ],
    roleMessages: [
      "Let's keep the results organized!",
      "Another report ready for review!",
      "Careful microscope checks ensure trustworthy results!",
    ],
  },
  pharmacy: {
    title: "Pharmacist Muse & Patient",
    roleTitle: "Pharmacy",
    idleActivities: [
      "Pharmacist Muse searching shelves · Patient waiting at counter…",
      "Checking prescription & preparing medicine package…",
    ],
    roleMessages: [
      "Let's prepare the next order!",
      "Medicine dispensing completed!",
      "Every pack checked neatly from the medicine shelves!",
    ],
  },
  billing: {
    title: "Billing Muse & Patient",
    roleTitle: "Billing Desk",
    idleActivities: [
      "Reviewing clear QR receipt while patient waits calmly…",
    ],
    roleMessages: [
      "Every receipt clear, fair & transparent!",
      "Smooth collections keep the whole clinic flowing!",
    ],
  },
  reports: {
    title: "Auditor Muse & Patient",
    roleTitle: "Reports & Audit",
    idleActivities: [
      "Reviewing daily financial records & audit logs…",
    ],
    roleMessages: [
      "Books organized and clinic operations audited cleanly!",
    ],
  },
  admin: {
    title: "Admin Muse & Patient",
    roleTitle: "Administration",
    idleActivities: [
      "Coordinating every clinic department seamlessly…",
    ],
    roleMessages: [
      "Every role protected and synchronized!",
    ],
  },
  dashboard: {
    title: "Clinic Muse & Patient",
    roleTitle: "Dashboard",
    idleActivities: [
      "Staff Muse & waiting Patient ready for Today's Clinic State!",
    ],
    roleMessages: [
      "Hello! Ready to make someone's day?",
      "Reception, Doctor, Lab & Pharmacy working as one team!",
    ],
  },
  welcome: {
    title: "AMC Staff & Patient 3D Companions",
    roleTitle: "Staff Welcome",
    idleActivities: [
      "Click Staff Muse or the waiting Patient to interact!",
    ],
    roleMessages: [
      "Assalam-o-Alaikum! Sign in to open your department portal.",
      "Tap Staff Muse or Patient anytime for cheerful 3D reactions!",
    ],
  },
};

// Note: NO minimized state — both 3D characters must always remain visible simultaneously.
export interface MusePreferences {
  soundEnabled: boolean; // OFF by default
  animationsEnabled: boolean;
  mode: "compact" | "expanded";
}

export const DEFAULT_MUSE_PREFS: MusePreferences = {
  soundEnabled: false,
  animationsEnabled: true,
  mode: "compact",
};

export const MUSE_STORAGE_KEY = "amc-muse-prefs-v2";

export function playMuseChime(
  reaction: MuseReactionId | PatientReactionId,
  soundEnabled: boolean
) {
  if (!soundEnabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      reaction === "celebrate" || reaction === "happy-dance"
        ? [523.25, 659.25, 783.99, 1046.5]
        : reaction === "look-up-wave" || reaction === "gentle-smile" || reaction === "shy-thanks"
          ? [493.88, 659.25]
          : [587.33, 783.99];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.04, now + i * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.25);
    });

    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    /* ignore audio errors */
  }
}

export interface WorkflowEventSignal {
  key: string;
  reaction: Exclude<MuseReactionId, "idle">;
  patientReaction?: Exclude<PatientReactionId, "waiting">;
  message: string;
}

export function detectWorkflowEventFromQuery(
  portal: MusePortal,
  params: URLSearchParams
): WorkflowEventSignal | null {
  if (portal === "reception") {
    if (params.get("visitStarted")) {
      return {
        key: `rec-visit-${params.get("visitStarted")}`,
        reaction: "wave",
        patientReaction: "shy-thanks",
        message: "Patient checked in and sent to the Doctor queue!",
      };
    }
    if (params.get("patient") && !params.get("duplicate")) {
      return {
        key: `rec-pat-${params.get("patient")}`,
        reaction: "celebrate",
        patientReaction: "gentle-smile",
        message: "Another patient registered! Great work!",
      };
    }
    if (params.get("merged")) {
      return {
        key: `rec-merge-${params.get("merged")}`,
        reaction: "thumbs-up",
        message: "Duplicate records merged safely!",
      };
    }
  }

  if (portal === "doctor") {
    if (params.get("saved")) {
      return {
        key: "doc-saved",
        reaction: "thumbs-up",
        patientReaction: "shy-thanks",
        message: "Consultation & prescription reviewed!",
      };
    }
    if (params.get("sentToBilling")) {
      return {
        key: "doc-billing",
        reaction: "encourage",
        patientReaction: "gentle-smile",
        message: "Lab results reviewed & forwarded to Billing!",
      };
    }
    if (params.get("recallCreated")) {
      return {
        key: "doc-recall",
        reaction: "blink-smile",
        message: "Recall request sent to Reception!",
      };
    }
  }

  if (portal === "lab") {
    if (params.get("released")) {
      return {
        key: "lab-rel",
        reaction: "celebrate",
        patientReaction: "gentle-smile",
        message: "Verified report released to the Doctor!",
      };
    }
    if (params.get("corrected")) {
      return {
        key: "lab-corr",
        reaction: "blink-smile",
        message: "Audited lab correction saved cleanly!",
      };
    }
  }

  if (portal === "pharmacy") {
    if (params.get("dispensed")) {
      return {
        key: "pharm-disp",
        reaction: "thumbs-up",
        patientReaction: "look-up-wave",
        message: "Medicine dispensing completed!",
      };
    }
    if (params.get("flagged")) {
      return {
        key: "pharm-flag",
        reaction: "thinking",
        message: "Unavailable item flagged for Doctor review.",
      };
    }
    if (params.get("medSaved")) {
      return {
        key: `pharm-med-${params.get("medSaved")}`,
        reaction: "encourage",
        message: "Medicine inventory updated!",
      };
    }
  }

  if (portal === "billing") {
    if (params.get("paid") || params.get("directPaid")) {
      return {
        key: `bill-paid-${params.get("directPaid") || "1"}`,
        reaction: "celebrate",
        patientReaction: "shy-thanks",
        message: "Payment collected cleanly by Reception!",
      };
    }
  }

  return null;
}
