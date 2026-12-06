// Role-based configuration, 12 expressive reactions, zero-dependency Web Audio chimes,
// and real workflow event mapping for the AMC Muse AI cartoon mascot.
// Strictly non-clinical: never accesses or displays any patient identity or clinical data.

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
  | "sleepy"
  | "celebrate"
  | "thumbs-up"
  | "heart"
  | "confused"
  | "encourage";

export interface MuseReactionDef {
  id: Exclude<MuseReactionId, "idle">;
  label: string;
  badge: string;
}

export const MUSE_REACTIONS: MuseReactionDef[] = [
  { id: "happy-dance", label: "Happy Dance", badge: "♪" },
  { id: "wave", label: "Cute Wave", badge: "👋" },
  { id: "blink-smile", label: "Blink & Smile", badge: "☺" },
  { id: "laugh", label: "Laughing", badge: "😄" },
  { id: "surprised", label: "Surprised", badge: "!" },
  { id: "thinking", label: "Thinking", badge: "?" },
  { id: "sleepy", label: "Sleepy", badge: "zZ" },
  { id: "celebrate", label: "Celebrate", badge: "★" },
  { id: "thumbs-up", label: "Thumbs-Up", badge: "👍" },
  { id: "heart", label: "Little Heart", badge: "♥" },
  { id: "confused", label: "Curious Tilt", badge: "〜" },
  { id: "encourage", label: "Cheer On", badge: "✨" },
];

export const GENERAL_MUSE_MESSAGES: string[] = [
  "Hello! Ready to make someone's day?",
  "You're doing great!",
  "Let's keep things moving!",
  "One patient at a time. We've got this!",
  "Excellent work!",
  "Time for a tiny smile!",
  "Oops! Let's check that again.",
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
    title: "Receptionist Muse",
    roleTitle: "Front Desk Assistant",
    idleActivities: [
      "Typing registration details on laptop…",
      "Checking scheduled appointments & recalls…",
      "Welcoming patients at the desk…",
    ],
    roleMessages: [
      "Another patient registered! Great work!",
      "Let's welcome the next patient!",
      "Every warm greeting at the desk starts healing early!",
      "Duplicates blocked & queues running cleanly!",
    ],
  },
  doctor: {
    title: "Doctor Muse",
    roleTitle: "Clinical Companion",
    idleActivities: [
      "Reviewing clinical chart & vitals…",
      "Checking gentle heartbeat rhythm…",
      "Preparing prescription notes neatly…",
    ],
    roleMessages: [
      "Ready for the next consultation?",
      "Prescription reviewed!",
      "Clear dosages & calm care keep every patient reassured!",
      "Let's check lab reports and keep healing moving!",
    ],
  },
  lab: {
    title: "Laboratory Muse",
    roleTitle: "Diagnostics Specialist",
    idleActivities: [
      "Checking optical microscope & slides…",
      "Running sample analyzer carefully…",
      "Entering & verifying lab parameters…",
    ],
    roleMessages: [
      "Let's keep the results organized!",
      "Another report ready for review!",
      "Clean samples & calibrated ranges mean trustworthy science!",
      "Double-checking every parameter before release!",
    ],
  },
  pharmacy: {
    title: "Pharmacist Muse",
    roleTitle: "Dispensary Assistant",
    idleActivities: [
      "Searching organized medicine shelves…",
      "Checking authorized prescription & batch…",
      "Preparing sealed medicine packages…",
    ],
    roleMessages: [
      "Let's prepare the next order!",
      "Medicine dispensing completed!",
      "Every pack verified against paid bills & expiry dates!",
      "Organizing shelves & keeping essential stock ready!",
    ],
  },
  billing: {
    title: "Cashier Muse",
    roleTitle: "Billing Counter Helper",
    idleActivities: [
      "Verifying itemized receipt & QR code…",
      "Reviewing welfare concessions carefully…",
    ],
    roleMessages: [
      "Every receipt clear, transparent & verified!",
      "Let's keep front-desk collections smooth!",
    ],
  },
  reports: {
    title: "Auditor Muse",
    roleTitle: "Reports & Audit Helper",
    idleActivities: [
      "Reviewing daily financial summary…",
      "Verifying immutable clinic audit trails…",
    ],
    roleMessages: [
      "Daily ledgers organized & balanced!",
      "Audit logs keep the clinic trustworthy & clear!",
    ],
  },
  admin: {
    title: "Director Muse",
    roleTitle: "System Operations Helper",
    idleActivities: [
      "Checking active staff roles & permissions…",
      "Keeping clinic catalogues synced…",
    ],
    roleMessages: [
      "Every department connected smoothly!",
      "Role-based access keeps every workflow safe!",
    ],
  },
  dashboard: {
    title: "Clinic Muse AI",
    roleTitle: "AMC Shift Companion",
    idleActivities: [
      "Monitoring Today's Clinic State…",
      "Cheering on every AMC department!",
    ],
    roleMessages: [
      "Hello! Ready to make someone's day?",
      "One team across Reception, Doctor, Lab & Pharmacy!",
    ],
  },
  welcome: {
    title: "Welcome to AMC Staff Portal",
    roleTitle: "Muse AI Assistant",
    idleActivities: [
      "Ready to greet the AMC team!",
      "Standing by for your shift sign-in…",
    ],
    roleMessages: [
      "Hello! Ready to make someone's day?",
      "Sign in safely to open your role-specific workspace!",
    ],
  },
};

export interface MusePreferences {
  soundEnabled: boolean; // OFF by default
  animationsEnabled: boolean;
  mode: "compact" | "expanded" | "minimized";
}

export const DEFAULT_MUSE_PREFS: MusePreferences = {
  soundEnabled: false,
  animationsEnabled: true,
  mode: "compact",
};

export const MUSE_STORAGE_KEY = "amc-muse-prefs-v1";

/**
 * Plays a very soft, pleasant Web Audio chime only when staff explicitly enables sound.
 */
export function playMuseChime(reaction: MuseReactionId, soundEnabled: boolean) {
  if (!soundEnabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes: number[] =
      reaction === "celebrate" || reaction === "happy-dance"
        ? [523.25, 659.25, 783.99, 1046.5]
        : reaction === "sleepy"
          ? [392.0, 329.63]
          : reaction === "confused" || reaction === "thinking"
            ? [440.0, 493.88]
            : [587.33, 783.99];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.25);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    /* ignore audio context restrictions */
  }
}

export interface WorkflowEventSignal {
  key: string;
  reaction: Exclude<MuseReactionId, "idle">;
  message: string;
}

/**
 * Maps real application redirect params onto Muse's workflow-aware reactions.
 * Never fabricates events or reads patient clinical info.
 */
export function detectWorkflowEventFromQuery(
  portal: MusePortal,
  params: URLSearchParams
): WorkflowEventSignal | null {
  if (portal === "reception") {
    if (params.get("visitStarted")) {
      return {
        key: `rec-visit-${params.get("visitStarted")}`,
        reaction: "wave",
        message: "Patient checked in and forwarded to the Doctor queue!",
      };
    }
    if (params.get("patient") && !params.get("duplicate")) {
      return {
        key: `rec-pat-${params.get("patient")}`,
        reaction: "celebrate",
        message: "Another patient registered! Great work!",
      };
    }
    if (params.get("merged")) {
      return {
        key: `rec-merge-${params.get("merged")}`,
        reaction: "thumbs-up",
        message: "Duplicate records merged cleanly — zero lost visits!",
      };
    }
  }

  if (portal === "doctor") {
    if (params.get("saved")) {
      return {
        key: "doc-saved",
        reaction: "thumbs-up",
        message: "Consultation & prescription saved cleanly!",
      };
    }
    if (params.get("sentToBilling")) {
      return {
        key: "doc-billing",
        reaction: "encourage",
        message: "Results reviewed & forwarded to Billing!",
      };
    }
    if (params.get("recallCreated")) {
      return {
        key: "doc-recall",
        reaction: "blink-smile",
        message: "Follow-up recall sent to Reception!",
      };
    }
  }

  if (portal === "lab") {
    if (params.get("released")) {
      return {
        key: "lab-rel",
        reaction: "celebrate",
        message: "Verified report released to the Doctor!",
      };
    }
    if (params.get("corrected")) {
      return {
        key: "lab-corr",
        reaction: "blink-smile",
        message: "Audited correction recorded safely!",
      };
    }
  }

  if (portal === "pharmacy") {
    if (params.get("dispensed")) {
      return {
        key: "pharm-disp",
        reaction: "thumbs-up",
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
        message: "Medicine catalogue updated!",
      };
    }
  }

  if (portal === "billing") {
    if (params.get("paid") || params.get("directPaid")) {
      return {
        key: `bill-paid-${params.get("directPaid") || "1"}`,
        reaction: "celebrate",
        message: "Payment collected and receipt settled!",
      };
    }
  }

  return null;
}
