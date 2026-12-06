// Kochoo (Staff Muse) & Pochoo (Patient Muse) — configuration, 16 coordinated duo
// interaction sequences, double-tap & single-tap states, role messages, and chimes.
// Strictly non-clinical: never reads or exposes any patient identity or clinical data.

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
  | "spin"
  | "jump"
  | "celebrate"
  | "thumbs-up"
  | "heart"
  | "encourage";

export type PatientReactionId =
  | "waiting"
  | "look-up-wave"
  | "gentle-smile"
  | "shy-thanks"
  | "surprised-hop"
  | "funny-dance"
  | "confused"
  | "yawn";

export type DuoSequenceId =
  | "kochoo-wave-pochoo"
  | "pochoo-ignores"
  | "tap-shoulder-surprise"
  | "laugh-and-confused"
  | "copy-dance"
  | "playful-chase"
  | "busy-vs-attention"
  | "sync-dance"
  | "funny-face-laugh"
  | "both-wave"
  | "jump-imitate"
  | "topi-surprise"
  | "pochoo-surprises-kochoo"
  | "playful-celebration";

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

export interface DuoSequenceDef {
  id: DuoSequenceId;
  label: string;
  durationMs: number;
  kochooLine?: string;
  pochooLine?: string;
}

export const KOCHOO_REACTIONS: MuseReactionDef[] = [
  { id: "happy-dance", label: "Happy Dance", badge: "♪" },
  { id: "wave", label: "Mischievous Wave", badge: "👋" },
  { id: "laugh", label: "Laughing", badge: "😄" },
  { id: "thumbs-up", label: "Thumbs-Up", badge: "👍" },
  { id: "adjust-topi", label: "Adjust Topi", badge: "✦" },
  { id: "jump", label: "Funny Jump", badge: "⬆" },
  { id: "spin", label: "Playful Spin", badge: "↻" },
  { id: "surprised", label: "Surprised", badge: "!" },
  { id: "celebrate", label: "Celebrate", badge: "★" },
];

// Kept for backwards test imports
export const STAFF_MUSE_REACTIONS = KOCHOO_REACTIONS;
export const MUSE_REACTIONS = KOCHOO_REACTIONS;

export const POCHOO_REACTIONS: PatientReactionDef[] = [
  {
    id: "look-up-wave",
    label: "Friendly Wave",
    message: "Assalamu Alaikum! Waiting politely.",
  },
  {
    id: "gentle-smile",
    label: "Gentle Smile",
    message: "Okay, okay! Feeling better!",
  },
  {
    id: "shy-thanks",
    label: "Shy Thanks",
    message: "Thank you, Kochoo!",
  },
  {
    id: "surprised-hop",
    label: "Surprised!",
    message: "What happened?!",
  },
  {
    id: "funny-dance",
    label: "Funny Dance",
    message: "Let's go!",
  },
  {
    id: "confused",
    label: "Curious Tilt",
    message: "Kochooooo!",
  },
];

export const PATIENT_REACTIONS = POCHOO_REACTIONS;

export const DUO_SEQUENCES: DuoSequenceDef[] = [
  {
    id: "kochoo-wave-pochoo",
    label: "Wave Tease",
    durationMs: 3200,
    kochooLine: "Pochoo, wake up!",
  },
  {
    id: "pochoo-ignores",
    label: "Sleepy Ignore",
    durationMs: 3200,
    kochooLine: "Come on, Pochoo!",
    pochooLine: "I'm still sleepy!",
  },
  {
    id: "tap-shoulder-surprise",
    label: "Shoulder Tap",
    durationMs: 3800,
    kochooLine: "Hehe! Got you!",
    pochooLine: "What happened?!",
  },
  {
    id: "laugh-and-confused",
    label: "Laugh & Confused",
    durationMs: 3400,
    kochooLine: "I'm the boss today!",
    pochooLine: "Kochooooo!",
  },
  {
    id: "copy-dance",
    label: "Copycat Dance",
    durationMs: 4000,
    kochooLine: "Let's get to work!",
    pochooLine: "Wait for me!",
  },
  {
    id: "playful-chase",
    label: "Playful Chase",
    durationMs: 4200,
    kochooLine: "Come on, Pochoo!",
    pochooLine: "Wait for me!",
  },
  {
    id: "busy-vs-attention",
    label: "Busy vs Attention",
    durationMs: 3600,
    kochooLine: "Let's get to work!",
    pochooLine: "Kochooooo!",
  },
  {
    id: "sync-dance",
    label: "Sync Dance",
    durationMs: 3800,
    kochooLine: "Mission accomplished!",
    pochooLine: "I'm ready now!",
  },
  {
    id: "funny-face-laugh",
    label: "Funny Face",
    durationMs: 3400,
    kochooLine: "Hehe! Got you!",
    pochooLine: "That was funny!",
  },
  {
    id: "both-wave",
    label: "Both Wave",
    durationMs: 3200,
    kochooLine: "Assalamu Alaikum! 😄",
    pochooLine: "Let's go!",
  },
  {
    id: "jump-imitate",
    label: "Jump Imitate",
    durationMs: 3600,
    kochooLine: "Look how high!",
    pochooLine: "Okay, okay!",
  },
  {
    id: "topi-surprise",
    label: "Topi Adjust",
    durationMs: 3500,
    kochooLine: "Look at my topi!",
    pochooLine: "What happened?!",
  },
  {
    id: "pochoo-surprises-kochoo",
    label: "Pochoo Surprise!",
    durationMs: 3600,
    pochooLine: "I'm ready now!",
    kochooLine: "Whoa, Pochoo!",
  },
  {
    id: "playful-celebration",
    label: "Duo Celebrate",
    durationMs: 4000,
    kochooLine: "Mission accomplished!",
    pochooLine: "That was funny!",
  },
];

export const KOCHOO_MESSAGES: string[] = [
  "Assalamu Alaikum! 😄",
  "Pochoo, wake up!",
  "Let's get to work!",
  "Hehe! Got you!",
  "Look at my topi!",
  "Come on, Pochoo!",
  "I'm the boss today!",
  "Mission accomplished!",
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

export const GENERAL_MUSE_MESSAGES = KOCHOO_MESSAGES;

export interface MusePortalConfig {
  title: string;
  roleTitle: string;
  idleActivities: string[];
  roleMessages: string[];
}

export const MUSE_PORTAL_CONFIG: Record<MusePortal, MusePortalConfig> = {
  reception: {
    title: "Kochoo & Pochoo — Reception",
    roleTitle: "Reception Desk",
    idleActivities: [
      "Kochoo on laptop · Pochoo resting calmly…",
      "Checking schedules while Pochoo waits gently…",
    ],
    roleMessages: [
      "Another patient registered! Great work!",
      "Assalamu Alaikum! Let's welcome the next patient!",
      "Let's get to work!",
    ],
  },
  doctor: {
    title: "Dr. Kochoo & Pochoo",
    roleTitle: "Consultation",
    idleActivities: [
      "Dr. Kochoo checking heartbeat · Pochoo seated…",
      "Reviewing chart while Pochoo rests calmly…",
    ],
    roleMessages: [
      "Ready for the next consultation?",
      "Prescription reviewed!",
      "Mission accomplished!",
    ],
  },
  lab: {
    title: "Lab Kochoo & Pochoo",
    roleTitle: "Laboratory",
    idleActivities: [
      "Kochoo on microscope & workbench · Pochoo waiting…",
      "Organizing sample tubes & checking lab results…",
    ],
    roleMessages: [
      "Let's keep the results organized!",
      "Another report ready for review!",
      "Look at my topi! Microscope ready!",
    ],
  },
  pharmacy: {
    title: "Pharmacist Kochoo & Pochoo",
    roleTitle: "Pharmacy",
    idleActivities: [
      "Kochoo checking medicine shelves · Pochoo waiting…",
      "Preparing medicine package neatly at counter…",
    ],
    roleMessages: [
      "Let's prepare the next order!",
      "Medicine dispensing completed!",
      "Mission accomplished!",
    ],
  },
  billing: {
    title: "Kochoo & Pochoo — Billing",
    roleTitle: "Billing Counter",
    idleActivities: ["Kochoo checking QR receipt · Pochoo waiting calmly…"],
    roleMessages: ["Every receipt clear & transparent!", "Let's get to work!"],
  },
  reports: {
    title: "Kochoo & Pochoo — Reports",
    roleTitle: "Reports & Audit",
    idleActivities: ["Kochoo reviewing clinic audit ledger…"],
    roleMessages: ["Numbers balanced cleanly!", "Mission accomplished!"],
  },
  admin: {
    title: "Kochoo & Pochoo — Admin",
    roleTitle: "Admin",
    idleActivities: ["Kochoo coordinating AMC clinic staff…"],
    roleMessages: ["I'm the boss today!", "Every department synced!"],
  },
  dashboard: {
    title: "Kochoo & Pochoo",
    roleTitle: "Clinic Dashboard",
    idleActivities: ["Kochoo working cheerfully · Pochoo waiting calmly…"],
    roleMessages: ["Assalamu Alaikum! 😄", "Let's get to work!", "Come on, Pochoo!"],
  },
  welcome: {
    title: "Meet Kochoo & Pochoo",
    roleTitle: "Welcome",
    idleActivities: ["Drag or tap Kochoo and Pochoo to play!"],
    roleMessages: ["Assalamu Alaikum! 😄", "Double-tap us for a surprise dance!"],
  },
};

export interface MusePreferences {
  soundEnabled: boolean; // Muted by default
  animationsEnabled: boolean;
  mode: "compact" | "expanded";
}

export const DEFAULT_MUSE_PREFS: MusePreferences = {
  soundEnabled: false,
  animationsEnabled: true,
  mode: "compact",
};

export const MUSE_STORAGE_KEY = "amc-kochoo-pochoo-prefs-v3";
export const DUO_POS_STORAGE_KEY = "amc-kochoo-pochoo-pos-v1";

export function playMuseChime(
  reaction: MuseReactionId | PatientReactionId | DuoSequenceId,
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
      reaction === "celebrate" ||
      reaction === "happy-dance" ||
      reaction === "sync-dance" ||
      reaction === "playful-celebration"
        ? [523.25, 659.25, 783.99, 1046.5]
        : reaction === "surprised" || reaction === "surprised-hop" || reaction === "tap-shoulder-surprise"
          ? [659.25, 987.77]
          : reaction === "playful-chase" || reaction === "jump-imitate"
            ? [587.33, 698.46, 880.0]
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
    /* ignore audio restrictions */
  }
}

export interface WorkflowEventSignal {
  key: string;
  reaction: Exclude<MuseReactionId, "idle">;
  patientReaction?: Exclude<PatientReactionId, "waiting">;
  duoSequence?: DuoSequenceId;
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
        message: "Patient forwarded to Doctor queue cleanly!",
      };
    }
    if (params.get("patient") && !params.get("duplicate")) {
      return {
        key: `rec-pat-${params.get("patient")}`,
        reaction: "celebrate",
        patientReaction: "gentle-smile",
        duoSequence: "playful-celebration",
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
        message: "Consultation & prescription saved!",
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
        message: "Patient recall sent to Reception!",
      };
    }
  }

  if (portal === "lab") {
    if (params.get("released")) {
      return {
        key: "lab-rel",
        reaction: "celebrate",
        patientReaction: "gentle-smile",
        duoSequence: "sync-dance",
        message: "Verified report released to the Doctor!",
      };
    }
    if (params.get("corrected")) {
      return {
        key: "lab-corr",
        reaction: "blink-smile",
        message: "Audited correction saved cleanly!",
      };
    }
  }

  if (portal === "pharmacy") {
    if (params.get("dispensed")) {
      return {
        key: "pharm-disp",
        reaction: "thumbs-up",
        patientReaction: "look-up-wave",
        duoSequence: "playful-celebration",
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
        patientReaction: "shy-thanks",
        duoSequence: "playful-celebration",
        message: "Payment collected and receipt settled!",
      };
    }
  }

  return null;
}
