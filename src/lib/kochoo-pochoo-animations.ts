// Centralized 100-Animation Inventory & Kinematic Evaluator (IDs 001–100)
// for Kochoo (Staff Muse) and Pochoo (Patient Muse).
// Each animation maps to distinct skeletal movements, world positions
// (Work Base vs Fun Base), facial expressions, and 3D prop interactions.

export type AnimCategory = "RECEPTION" | "DOCTOR" | "LAB" | "PHARMACY" | "FUN_DUO";

export type MascotState =
  | "Idle"
  | "Working"
  | "Thinking"
  | "Observing"
  | "Walking"
  | "Running"
  | "Dancing"
  | "Interacting"
  | "Reacting"
  | "Celebrating"
  | "Returning to Work";

export type EyeExpr = "normal" | "blink" | "squint" | "wide" | "wink" | "sleepy" | "confused";
export type MouthExpr = "smile" | "grin" | "openLaugh" | "surprisedO" | "calm" | "yawn" | "funny";

export type HeldProp =
  | "none"
  | "clipboard"
  | "pen"
  | "phone"
  | "stethoscope"
  | "tablet"
  | "testTube"
  | "medBox1"
  | "medBoxes2"
  | "medBag";

export interface CharacterPose {
  // Position relative to character's Work Base anchor (0,0,0)
  // Note: Fun Base center is shifted cleanly to +1.85 in world X from Work Base
  x: number;
  y: number;
  z: number;
  rotY: number;
  torsoRotX: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  walkStride: number; // 0 = seated/still, >0 drives alternating leg & arm gait
  seated: boolean;
  eye: EyeExpr;
  mouth: MouthExpr;
  thumbUp?: boolean;
  topiLift?: number;
}

export interface DuoFramePose {
  kochoo: CharacterPose;
  pochoo: CharacterPose;
  prop: HeldProp;
  sparkles: "none" | "kochoo" | "pochoo" | "both";
  showHideProp?: boolean;
}

export interface AnimDefinition {
  id: string; // "001" .. "100"
  num: number;
  category: AnimCategory;
  name: string;
  kochooState: MascotState;
  pochooState: MascotState;
  durationMs: number;
  isFun?: boolean;
  evaluate: (p: number, timeSec: number) => DuoFramePose;
}

const pi = Math.PI;
const sin = Math.sin;
const cos = Math.cos;
const abs = Math.abs;

function pingPong(p: number): number {
  return p < 0.5 ? p * 2 : (1 - p) * 2;
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function baseKochooPose(): CharacterPose {
  return {
    x: 0,
    y: 0,
    z: 0,
    rotY: 0.16,
    torsoRotX: 0,
    torsoRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    leftArmX: -0.45,
    leftArmZ: -0.14,
    rightArmX: -0.45,
    rightArmZ: 0.14,
    walkStride: 0,
    seated: true,
    eye: "normal",
    mouth: "smile",
    thumbUp: false,
    topiLift: 0,
  };
}

function basePochooPose(): CharacterPose {
  return {
    x: 0,
    y: 0,
    z: 0,
    rotY: -0.2,
    torsoRotX: 0.1,
    torsoRotZ: 0,
    headRotX: 0.27,
    headRotY: 0,
    headRotZ: 0,
    leftArmX: -0.64,
    leftArmZ: -0.14,
    rightArmX: -0.64,
    rightArmZ: 0.14,
    walkStride: 0,
    seated: true,
    eye: "sleepy",
    mouth: "calm",
  };
}

function kMove(
  patch: Partial<CharacterPose>,
  pPatch: Partial<CharacterPose> = {},
  prop: HeldProp = "none",
  sparkles: "none" | "kochoo" | "pochoo" | "both" = "none",
  showHideProp = false
): DuoFramePose {
  return {
    kochoo: { ...baseKochooPose(), ...patch },
    pochoo: { ...basePochooPose(), ...pPatch },
    prop,
    sparkles,
    showHideProp,
  };
}

export const ANIMATIONS_INVENTORY: AnimDefinition[] = [
  // ==================== CATEGORY A: RECEPTION WORK (001–025) ====================
  {
    id: "001", num: 1, category: "RECEPTION", name: "Types continuously on laptop",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ headRotX: 0.14, leftArmX: -0.78 + sin(t * 16) * 0.18, rightArmX: -0.78 - sin(t * 16) * 0.18, torsoRotX: 0.05 }),
  },
  {
    id: "002", num: 2, category: "RECEPTION", name: "Pauses typing and carefully reads screen",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ headRotX: -0.05 + pingPong(p) * 0.06, headRotY: -0.1 + sin(p * pi * 2) * 0.08, leftArmX: -0.35, rightArmX: -0.35, eye: "normal", mouth: "calm" }),
  },
  {
    id: "003", num: 3, category: "RECEPTION", name: "Uses mouse to navigate computer",
    kochooState: "Working", pochooState: "Idle", durationMs: 2400,
    evaluate: (p, t) => kMove({ headRotX: 0.08, rightArmX: -0.75, rightArmZ: 0.25 + sin(t * 9) * 0.22, leftArmX: -0.3, mouth: "smile" }),
  },
  {
    id: "004", num: 4, category: "RECEPTION", name: "Opens patient registration clipboard",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.1 * easeInOut(pingPong(p)), rightArmX: -0.85, rotY: 0.25 * pingPong(p), headRotX: 0.18 }, {}, "clipboard"),
  },
  {
    id: "005", num: 5, category: "RECEPTION", name: "Writes patient details on form",
    kochooState: "Working", pochooState: "Idle", durationMs: 2700,
    evaluate: (p, t) => kMove({ leftArmX: -0.92, rightArmX: -1.0 + sin(t * 14) * 0.14, rightArmZ: -0.15 + cos(t * 12) * 0.15, headRotX: 0.22 }, {}, "pen"),
  },
  {
    id: "006", num: 6, category: "RECEPTION", name: "Checks document and turns page",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ leftArmX: -0.95, rightArmX: -1.1 - sin(p * pi * 2) * 0.35, rightArmZ: -0.25 * pingPong(p), headRotX: 0.15, headRotZ: 0.06 }, {}, "clipboard"),
  },
  {
    id: "007", num: 7, category: "RECEPTION", name: "Looks toward arriving Pochoo",
    kochooState: "Observing", pochooState: "Observing", durationMs: 2400,
    evaluate: (p) => kMove({ headRotY: 0.65 * easeInOut(pingPong(p)), rotY: 0.35 * pingPong(p), eye: "wide" }, { headRotY: -0.35 * pingPong(p), headRotX: 0.1 }),
  },
  {
    id: "008", num: 8, category: "RECEPTION", name: "Performs welcoming hand gesture",
    kochooState: "Interacting", pochooState: "Observing", durationMs: 2500,
    evaluate: (p) => kMove({ rotY: 0.45, rightArmX: -1.65 * easeInOut(pingPong(p)), rightArmZ: -0.35, headRotY: 0.35, mouth: "grin" }, { headRotX: 0.08 }),
  },
  {
    id: "009", num: 9, category: "RECEPTION", name: "Stands up from reception chair",
    kochooState: "Walking", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => { const s = easeInOut(p); return kMove({ y: 0.02 * s, z: -0.12 * s, seated: s < 0.35, leftArmX: -0.25, rightArmX: -0.25 }); },
  },
  {
    id: "010", num: 10, category: "RECEPTION", name: "Walks around reception desk",
    kochooState: "Walking", pochooState: "Observing", durationMs: 3000,
    evaluate: (p, t) => { const ang = p * pi * 2; return kMove({ x: sin(ang) * 0.48, z: (1 - cos(ang)) * 0.25, y: abs(sin(t * 9)) * 0.06, rotY: ang, seated: false, walkStride: 1 }, { headRotY: -0.3 }); },
  },
  {
    id: "011", num: 11, category: "RECEPTION", name: "Returns and sits on reception chair",
    kochooState: "Returning to Work", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => { const s = 1 - easeInOut(p); return kMove({ x: 0.28 * s, y: 0.02 * s, rotY: 0.16 + 0.5 * s, seated: p > 0.55, walkStride: s > 0.2 ? 0.8 : 0 }); },
  },
  {
    id: "012", num: 12, category: "RECEPTION", name: "Looks at appointment schedule",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ headRotX: -0.1, headRotY: -0.45 * pingPong(p), torsoRotZ: 0.08 * pingPong(p), rightArmX: -0.8, rightArmZ: 0.3 }, {}, "tablet"),
  },
  {
    id: "013", num: 13, category: "RECEPTION", name: "Points toward waiting area / Doctor",
    kochooState: "Interacting", pochooState: "Observing", durationMs: 2500,
    evaluate: (p) => kMove({ rotY: 0.5, rightArmX: -1.55, rightArmZ: -0.65 * easeInOut(pingPong(p)), headRotY: 0.45, mouth: "grin" }, { headRotY: -0.25, headRotX: 0.1, eye: "wide", mouth: "calm" }),
  },
  {
    id: "014", num: 14, category: "RECEPTION", name: "Checks notification on laptop",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ torsoRotX: 0.16 * pingPong(p), headRotX: 0.12, eye: p > 0.35 && p < 0.75 ? "wide" : "normal", mouth: "surprisedO" }),
  },
  {
    id: "015", num: 15, category: "RECEPTION", name: "Raises one finger asking for a moment",
    kochooState: "Interacting", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ rightArmX: -2.1 * easeInOut(pingPong(p)), rightArmZ: 0.1, headRotY: 0.35, headRotZ: -0.08, mouth: "calm" }),
  },
  {
    id: "016", num: 16, category: "RECEPTION", name: "Picks up clipboard and examines it",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.25 * easeInOut(pingPong(p)), rightArmX: -1.05 * easeInOut(pingPong(p)), headRotX: 0.2 * pingPong(p), headRotZ: 0.1 }, {}, "clipboard"),
  },
  {
    id: "017", num: 17, category: "RECEPTION", name: "Organizes papers on the desk",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p, t) => kMove({ leftArmX: -0.75, leftArmZ: -0.2 + sin(t * 8) * 0.25, rightArmX: -0.75, rightArmZ: 0.2 - sin(t * 8) * 0.25, torsoRotX: 0.08 }),
  },
  {
    id: "018", num: 18, category: "RECEPTION", name: "Answers a pretend telephone call",
    kochooState: "Working", pochooState: "Idle", durationMs: 2800,
    evaluate: (p, t) => kMove({ rightArmX: -2.35, rightArmZ: 0.22, headRotZ: -0.18, headRotX: -0.04 + sin(t * 8) * 0.06, mouth: sin(t * 10) > 0 ? "openLaugh" : "smile" }, {}, "phone"),
  },
  {
    id: "019", num: 19, category: "RECEPTION", name: "Waves toward Pochoo",
    kochooState: "Interacting", pochooState: "Observing", durationMs: 2500,
    evaluate: (p, t) => kMove({ rotY: 0.65, rightArmX: -2.4, rightArmZ: -0.4 + sin(t * 13) * 0.38, headRotY: 0.35, mouth: "grin" }, { headRotY: -0.2 }),
  },
  {
    id: "020", num: 20, category: "RECEPTION", name: "Gives Pochoo warm welcoming nod",
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 2500,
    evaluate: (p) => kMove({ rotY: 0.55, headRotX: sin(p * pi * 4) * 0.2, leftArmX: -1.1, rightArmX: -1.1, mouth: "grin", eye: "squint" }, { headRotX: 0.05, mouth: "smile" }),
  },
  {
    id: "021", num: 21, category: "RECEPTION", name: "Looks confused at notification",
    kochooState: "Thinking", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ headRotZ: 0.26 * pingPong(p), headRotX: 0.06, torsoRotZ: -0.06, eye: "confused", mouth: "funny" }),
  },
  {
    id: "022", num: 22, category: "RECEPTION", name: "Thinks with hand near chin",
    kochooState: "Thinking", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ rightArmX: -2.15, rightArmZ: 0.35, headRotX: -0.14, headRotZ: 0.12, eye: "normal", mouth: "calm" }),
  },
  {
    id: "023", num: 23, category: "RECEPTION", name: "Celebrates successful registration",
    kochooState: "Celebrating", pochooState: "Reacting", durationMs: 2800,
    evaluate: (p, t) => kMove({ y: abs(sin(t * 8)) * 0.16, leftArmX: -2.35, rightArmX: -2.35, leftArmZ: -0.35, rightArmZ: 0.35, mouth: "openLaugh", eye: "squint" }, { headRotX: 0.05, mouth: "smile" }, "none", "kochoo"),
  },
  {
    id: "024", num: 24, category: "RECEPTION", name: "Gives cheerful thumbs-up",
    kochooState: "Reacting", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ rightArmX: -1.45, rightArmZ: -0.1, headRotZ: -0.08, eye: "wink", mouth: "grin", thumbUp: true }, {}, "none", "kochoo"),
  },
  {
    id: "025", num: 25, category: "RECEPTION", name: "Returns to focused computer work",
    kochooState: "Returning to Work", pochooState: "Idle", durationMs: 2400,
    evaluate: (p, t) => kMove({ rotY: 0.16, torsoRotX: 0.06, headRotX: 0.14, leftArmX: -0.75 + sin(t * 10) * 0.08, rightArmX: -0.75 - sin(t * 10) * 0.08 }),
  },

  // ==================== CATEGORY B: DOCTOR WORK (026–050) ====================
  {
    id: "026", num: 26, category: "DOCTOR", name: "Listens to heartbeat with stethoscope",
    kochooState: "Working", pochooState: "Observing", durationMs: 3000,
    evaluate: (p) => { const reach = easeInOut(pingPong(p)); return kMove({ x: 0.42 * reach, rotY: 0.85 * reach, rightArmX: -1.35 * reach - 0.3, torsoRotX: 0.12 * reach, headRotY: 0.25 }, { headRotY: -0.35 * reach, headRotX: 0.05, mouth: "calm" }, "stethoscope"); },
  },
  {
    id: "027", num: 27, category: "DOCTOR", name: "Places stethoscope around neck",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ leftArmX: -2.2 * pingPong(p), rightArmX: -2.2 * pingPong(p), leftArmZ: 0.25, rightArmZ: -0.25, headRotX: -0.1 }),
  },
  {
    id: "028", num: 28, category: "DOCTOR", name: "Checks medical clipboard",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ leftArmX: -1.05, rightArmX: -0.9, headRotX: 0.2, headRotY: -0.12 }, {}, "clipboard"),
  },
  {
    id: "029", num: 29, category: "DOCTOR", name: "Writes prescription",
    kochooState: "Working", pochooState: "Idle", durationMs: 2700,
    evaluate: (p, t) => kMove({ leftArmX: -0.85, rightArmX: -0.95 + sin(t * 15) * 0.12, rightArmZ: -0.1 + cos(t * 11) * 0.14, headRotX: 0.22, torsoRotX: 0.06 }, {}, "pen"),
  },
  {
    id: "030", num: 30, category: "DOCTOR", name: "Turns prescription page",
    kochooState: "Working", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ leftArmX: -0.95, rightArmX: -1.35 * pingPong(p), rightArmZ: -0.3 * pingPong(p), headRotX: 0.14 }, {}, "clipboard"),
  },
  {
    id: "031", num: 31, category: "DOCTOR", name: "Reviews patient medical chart",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.15, rightArmX: -1.15, headRotX: 0.1, headRotY: sin(p * pi * 2) * 0.16, mouth: "calm" }, {}, "tablet"),
  },
  {
    id: "032", num: 32, category: "DOCTOR", name: "Looks thoughtfully at medical report",
    kochooState: "Thinking", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.0, rightArmX: -2.1, rightArmZ: 0.3, headRotZ: 0.14, headRotX: -0.05 }, {}, "clipboard"),
  },
  {
    id: "033", num: 33, category: "DOCTOR", name: "Checks tablet or computer",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p, t) => kMove({ leftArmX: -1.0, rightArmX: -0.95 + sin(t * 8) * 0.1, headRotX: 0.16, eye: "normal" }, {}, "tablet"),
  },
  {
    id: "034", num: 34, category: "DOCTOR", name: "Points toward medical chart",
    kochooState: "Working", pochooState: "Observing", durationMs: 2500,
    evaluate: (p) => kMove({ rightArmX: -1.55, rightArmZ: 0.45 * pingPong(p), headRotY: -0.3, mouth: "smile" }, { headRotY: -0.25 }),
  },
  {
    id: "035", num: 35, category: "DOCTOR", name: "Gentle reassuring examination gesture",
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 2600,
    evaluate: (p) => kMove({ rotY: 0.65, rightArmX: -1.2 * pingPong(p), leftArmX: -1.1 * pingPong(p), headRotX: sin(p * pi * 2) * 0.12, mouth: "grin" }, { headRotX: 0.04, mouth: "smile" }),
  },
  {
    id: "036", num: 36, category: "DOCTOR", name: "Adjusts doctor white coat",
    kochooState: "Working", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ leftArmX: -1.15 * pingPong(p), rightArmX: -1.15 * pingPong(p), leftArmZ: 0.2, rightArmZ: -0.2, torsoRotZ: sin(p * pi * 2) * 0.06, headRotX: -0.08 }),
  },
  {
    id: "037", num: 37, category: "DOCTOR", name: "Sits comfortably at doctor desk",
    kochooState: "Working", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ y: -0.02 * pingPong(p), rotY: 0.12, leftArmX: -0.65, rightArmX: -0.65, mouth: "smile" }),
  },
  {
    id: "038", num: 38, category: "DOCTOR", name: "Stands up from doctor chair",
    kochooState: "Walking", pochooState: "Observing", durationMs: 2500,
    evaluate: (p) => { const s = easeInOut(p); return kMove({ y: 0.02 * s, z: -0.1 * s, seated: s < 0.35, leftArmX: -0.3, rightArmX: -0.3 }); },
  },
  {
    id: "039", num: 39, category: "DOCTOR", name: "Walks cheerfully toward Pochoo",
    kochooState: "Walking", pochooState: "Observing", durationMs: 2800,
    evaluate: (p, t) => { const s = easeInOut(pingPong(p)); return kMove({ x: 0.58 * s, y: abs(sin(t * 9)) * 0.05, rotY: 0.85 * s, seated: s < 0.15, walkStride: s > 0.1 ? 1 : 0 }, { headRotY: -0.35 * s, headRotX: 0.05 }); },
  },
  {
    id: "040", num: 40, category: "DOCTOR", name: "Gives reassuring nod to Pochoo",
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 2500,
    evaluate: (p) => kMove({ rotY: 0.72, headRotX: sin(p * pi * 4) * 0.22, headRotY: 0.25, rightArmX: -1.1, mouth: "grin" }, { headRotX: sin(p * pi * 2) * 0.12, mouth: "smile" }),
  },
  {
    id: "041", num: 41, category: "DOCTOR", name: "Checks imaginary blood pressure monitor",
    kochooState: "Working", pochooState: "Observing", durationMs: 2700,
    evaluate: (p, t) => kMove({ rotY: -0.45 * pingPong(p), headRotX: -0.12, leftArmX: -1.3 + sin(t * 8) * 0.1, rightArmX: -1.0 }, { headRotY: -0.3, mouth: "calm" }),
  },
  {
    id: "042", num: 42, category: "DOCTOR", name: "Examines a medical diagram",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ headRotY: -0.3 + sin(p * pi * 2) * 0.2, headRotX: -0.12, rightArmX: -1.4, rightArmZ: -0.2 }, {}, "tablet"),
  },
  {
    id: "043", num: 43, category: "DOCTOR", name: "Thinks deeply while holding pen",
    kochooState: "Thinking", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ rightArmX: -2.2, rightArmZ: 0.32, headRotX: -0.16, headRotZ: 0.15, eye: "squint" }, {}, "pen"),
  },
  {
    id: "044", num: 44, category: "DOCTOR", name: "Writes notes on clipboard",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ leftArmX: -0.9, rightArmX: -0.95 + sin(t * 14) * 0.15, headRotX: 0.22 }, {}, "clipboard"),
  },
  {
    id: "045", num: 45, category: "DOCTOR", name: "Reviews a laboratory report",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.2, rightArmX: -1.2, headRotX: 0.08, headRotZ: -0.06, eye: "wide" }, {}, "tablet"),
  },
  {
    id: "046", num: 46, category: "DOCTOR", name: "Looks at Pochoo and nods warmly",
    kochooState: "Interacting", pochooState: "Observing", durationMs: 2400,
    evaluate: (p) => kMove({ headRotY: 0.6, headRotX: sin(p * pi * 4) * 0.18, mouth: "grin" }, { headRotY: -0.35, headRotX: 0.1 }),
  },
  {
    id: "047", num: 47, category: "DOCTOR", name: "Explains care plan with hand gestures",
    kochooState: "Interacting", pochooState: "Observing", durationMs: 2700,
    evaluate: (p, t) => kMove({ rotY: 0.65, leftArmX: -1.2 + sin(t * 7) * 0.35, rightArmX: -1.2 - sin(t * 7) * 0.35, leftArmZ: -0.25, rightArmZ: 0.25, mouth: "openLaugh" }, { headRotY: -0.35, mouth: "smile" }),
  },
  {
    id: "048", num: 48, category: "DOCTOR", name: "Gives friendly thumbs-up",
    kochooState: "Reacting", pochooState: "Reacting", durationMs: 2400,
    evaluate: () => kMove({ rightArmX: -1.45, thumbUp: true, eye: "wink", mouth: "grin" }, { headRotX: 0.06, mouth: "smile" }, "none", "kochoo"),
  },
  {
    id: "049", num: 49, category: "DOCTOR", name: "Celebrates completing consultation",
    kochooState: "Celebrating", pochooState: "Reacting", durationMs: 2800,
    evaluate: (p, t) => kMove({ y: abs(sin(t * 8)) * 0.15, leftArmX: -2.35, rightArmX: -2.35, mouth: "openLaugh", eye: "squint" }, { headRotX: 0.05, mouth: "smile" }, "none", "both"),
  },
  {
    id: "050", num: 50, category: "DOCTOR", name: "Returns to medical workstation",
    kochooState: "Returning to Work", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ rotY: 0.16, leftArmX: -0.65, rightArmX: -0.65, headRotX: 0.12 }),
  },

  // ==================== CATEGORY C: LABORATORY WORK (051–062) ====================
  {
    id: "051", num: 51, category: "LAB", name: "Looks through optical microscope",
    kochooState: "Working", pochooState: "Idle", durationMs: 2800,
    evaluate: (p) => kMove({ torsoRotX: 0.22 * pingPong(p), headRotX: 0.28, x: 0.15 * pingPong(p), leftArmX: -0.8, rightArmX: -0.8, eye: "squint" }),
  },
  {
    id: "052", num: 52, category: "LAB", name: "Adjusts microscope focus knob",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ torsoRotX: 0.18, x: 0.12, rightArmX: -0.95, rightArmZ: 0.15 + sin(t * 9) * 0.14, headRotX: 0.22 }),
  },
  {
    id: "053", num: 53, category: "LAB", name: "Places sample tube in rack",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.35 * pingPong(p), leftArmZ: -0.35 * pingPong(p), torsoRotZ: -0.1 * pingPong(p), headRotY: -0.25 }, {}, "testTube"),
  },
  {
    id: "054", num: 54, category: "LAB", name: "Carefully arranges laboratory tubes",
    kochooState: "Working", pochooState: "Idle", durationMs: 2700,
    evaluate: (p, t) => kMove({ leftArmX: -0.95, rightArmX: -0.95, leftArmZ: -0.25 + sin(t * 6) * 0.2, headRotX: 0.18, headRotY: -0.2 }, {}, "testTube"),
  },
  {
    id: "055", num: 55, category: "LAB", name: "Operates laboratory analyzer",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ rightArmX: -1.1 + sin(t * 10) * 0.2, torsoRotX: 0.1, headRotX: 0.12, mouth: "smile" }),
  },
  {
    id: "056", num: 56, category: "LAB", name: "Observes lab machine running",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ headRotZ: 0.14 * pingPong(p), headRotX: 0.08, leftArmX: -0.4, rightArmX: -0.4, eye: "wide" }),
  },
  {
    id: "057", num: 57, category: "LAB", name: "Checks laboratory screen readout",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ torsoRotX: 0.12 * pingPong(p), headRotY: sin(p * pi * 2) * 0.18, eye: "normal" }),
  },
  {
    id: "058", num: 58, category: "LAB", name: "Enters lab results into computer",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ leftArmX: -0.82 + sin(t * 16) * 0.18, rightArmX: -0.82 - sin(t * 16) * 0.18, headRotX: 0.16 }),
  },
  {
    id: "059", num: 59, category: "LAB", name: "Compares report with lab chart",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ leftArmX: -1.15, rightArmX: -1.15, headRotY: sin(p * pi * 2) * 0.25, headRotX: 0.1 }, {}, "tablet"),
  },
  {
    id: "060", num: 60, category: "LAB", name: "Checks protective lab gloves",
    kochooState: "Working", pochooState: "Idle", durationMs: 2400,
    evaluate: (p) => kMove({ leftArmX: -1.55 * pingPong(p), rightArmX: -1.55 * pingPong(p), leftArmZ: 0.22, rightArmZ: -0.22, headRotX: 0.12 }),
  },
  {
    id: "061", num: 61, category: "LAB", name: "Organizes laboratory equipment",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ x: sin(p * pi * 2) * 0.18, leftArmX: -0.9, rightArmX: -0.9, rotY: 0.16 + sin(t * 4) * 0.28 }),
  },
  {
    id: "062", num: 62, category: "LAB", name: "Celebrates completing lab report",
    kochooState: "Celebrating", pochooState: "Reacting", durationMs: 2800,
    evaluate: (p, t) => kMove({ y: abs(sin(t * 8)) * 0.16, leftArmX: -2.35, rightArmX: -2.35, mouth: "openLaugh", eye: "squint" }, { mouth: "smile" }, "none", "kochoo"),
  },

  // ==================== CATEGORY D: PHARMACY WORK (063–075) ====================
  {
    id: "063", num: 63, category: "PHARMACY", name: "Searches through medicine shelves",
    kochooState: "Working", pochooState: "Idle", durationMs: 2700,
    evaluate: (p) => kMove({ rotY: -2.2 * pingPong(p), headRotY: -0.35 * pingPong(p), rightArmX: -1.3 * pingPong(p) }),
  },
  {
    id: "064", num: 64, category: "PHARMACY", name: "Stretches upward to reach medicine box",
    kochooState: "Working", pochooState: "Idle", durationMs: 2700,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); return kMove({ y: 0.16 * s, rotY: -1.6 * s, rightArmX: -2.75 * s, headRotX: -0.25 * s }, {}, "medBox1"); },
  },
  {
    id: "065", num: 65, category: "PHARMACY", name: "Picks up a medicine package",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ rightArmX: -1.35 * pingPong(p), leftArmX: -1.05 * pingPong(p), headRotX: 0.12 }, {}, "medBox1"),
  },
  {
    id: "066", num: 66, category: "PHARMACY", name: "Reads medicine label carefully",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ leftArmX: -1.45, rightArmX: -1.45, headRotX: 0.15, eye: "squint" }, {}, "medBox1"),
  },
  {
    id: "067", num: 67, category: "PHARMACY", name: "Compares two medicine packages",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2700,
    evaluate: (p) => kMove({ leftArmX: -1.35, rightArmX: -1.35, leftArmZ: -0.35, rightArmZ: 0.35, headRotY: sin(p * pi * 4) * 0.35 }, {}, "medBoxes2"),
  },
  {
    id: "068", num: 68, category: "PHARMACY", name: "Arranges medicine boxes on shelf",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ rotY: -1.9 * pingPong(p), leftArmX: -1.4 + sin(t * 7) * 0.25, rightArmX: -1.4 - sin(t * 7) * 0.25 }, {}, "medBox1"),
  },
  {
    id: "069", num: 69, category: "PHARMACY", name: "Organizes syrup bottles",
    kochooState: "Working", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ leftArmX: -1.05, rightArmX: -1.05, rightArmZ: sin(t * 6) * 0.3, torsoRotZ: sin(t * 5) * 0.08 }),
  },
  {
    id: "070", num: 70, category: "PHARMACY", name: "Checks authorized prescription",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ leftArmX: -1.15, rightArmX: -1.15, headRotX: 0.18, headRotZ: 0.08 }, {}, "tablet"),
  },
  {
    id: "071", num: 71, category: "PHARMACY", name: "Places medicines into pharmacy bag",
    kochooState: "Working", pochooState: "Idle", durationMs: 2700,
    evaluate: (p, t) => kMove({ leftArmX: -0.95, rightArmX: -1.4 + sin(t * 10) * 0.3, headRotX: 0.16 }, {}, "medBag"),
  },
  {
    id: "072", num: 72, category: "PHARMACY", name: "Seals medicine package neatly",
    kochooState: "Working", pochooState: "Idle", durationMs: 2500,
    evaluate: (p) => kMove({ leftArmX: -1.1, rightArmX: -1.1, leftArmZ: 0.22 * pingPong(p), rightArmZ: -0.22 * pingPong(p), headRotX: 0.18 }, {}, "medBag"),
  },
  {
    id: "073", num: 73, category: "PHARMACY", name: "Inspects medicine cabinet inventory",
    kochooState: "Observing", pochooState: "Idle", durationMs: 2600,
    evaluate: (p) => kMove({ rotY: -2.1 * pingPong(p), headRotX: -0.18 * pingPong(p), rightArmX: -2.1 * pingPong(p) }),
  },
  {
    id: "074", num: 74, category: "PHARMACY", name: "Hands medicine package to Pochoo",
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 2900,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); return kMove({ x: 0.35 * s, rotY: 0.78 * s, leftArmX: -1.25 * s - 0.3, rightArmX: -1.25 * s - 0.3, mouth: "grin" }, { leftArmX: -1.15 * s - 0.4, rightArmX: -1.15 * s - 0.4, headRotY: -0.35 * s, headRotX: 0.04, mouth: "smile" }, "medBag"); },
  },
  {
    id: "075", num: 75, category: "PHARMACY", name: "Celebrates completed dispensing task",
    kochooState: "Celebrating", pochooState: "Reacting", durationMs: 2800,
    evaluate: (p, t) => kMove({ y: abs(sin(t * 8)) * 0.16, leftArmX: -2.35, rightArmX: -2.35, mouth: "openLaugh", eye: "squint" }, { headRotX: 0.05, mouth: "smile" }, "none", "both"),
  },

  // ==================== CATEGORY E: FUN BASE & DUO INTERACTIONS (076–100) ====================
  {
    id: "076", num: 76, category: "FUN_DUO", name: "Kochoo dances joyfully while Pochoo watches", isFun: true,
    kochooState: "Dancing", pochooState: "Observing", durationMs: 3200,
    evaluate: (p, t) => { const move = easeInOut(pingPong(p)); return kMove({ x: 2.75 * move, z: 0.26 * move, y: abs(sin(t * 9)) * 0.18, rotY: sin(t * 5) * 0.35, leftArmX: -2.1 + sin(t * 10) * 0.45, rightArmX: -2.1 - sin(t * 10) * 0.45, seated: move < 0.1, walkStride: 1, eye: "squint", mouth: "grin" }, { headRotY: 0.45 * move, headRotX: 0.06, eye: "normal", mouth: "smile" }, "none", "kochoo"); },
  },
  {
    id: "077", num: 77, category: "FUN_DUO", name: "Pochoo suddenly joins Kochoo's dance", isFun: true,
    kochooState: "Dancing", pochooState: "Dancing", durationMs: 3400,
    evaluate: (p, t) => { const move = easeInOut(pingPong(p)); return kMove({ x: 2.72 * move, z: 0.25 * move, y: abs(sin(t * 9)) * 0.18, leftArmX: -2.1 + sin(t * 10) * 0.45, rightArmX: -2.1 - sin(t * 10) * 0.45, seated: move < 0.1, walkStride: 1, eye: "squint", mouth: "openLaugh" }, { x: 1.95 * move, z: 0.04 * move, y: abs(sin(t * 9 + 0.4)) * 0.18, torsoRotX: 0, headRotX: -0.04, leftArmX: -2.1 + sin(t * 10) * 0.45, rightArmX: -2.1 - sin(t * 10) * 0.45, seated: move < 0.1, walkStride: 1, eye: "normal", mouth: "openLaugh" }, "none", "both"); },
  },
  {
    id: "078", num: 78, category: "FUN_DUO", name: "Both perform synchronized jumping", isFun: true,
    kochooState: "Dancing", pochooState: "Dancing", durationMs: 3000,
    evaluate: (p, t) => { const move = easeInOut(pingPong(p)); const j = abs(sin(t * 7.5)) * 0.36; return kMove({ x: 2.72 * move, z: 0.24 * move, y: j, leftArmX: -2.35, rightArmX: -2.35, seated: move < 0.1, mouth: "openLaugh" }, { x: 1.95 * move, z: 0.04 * move, y: j, torsoRotX: 0, headRotX: -0.05, leftArmX: -2.35, rightArmX: -2.35, seated: move < 0.1, eye: "wide", mouth: "openLaugh" }, "none", "both"); },
  },
  {
    id: "079", num: 79, category: "FUN_DUO", name: "Kochoo runs playfully around Pochoo", isFun: true,
    kochooState: "Running", pochooState: "Observing", durationMs: 3600,
    evaluate: (p, t) => { const ang = p * pi * 2; return kMove({ x: 0.9 + cos(ang) * 0.55, z: sin(ang) * 0.48, y: abs(sin(t * 14)) * 0.12, rotY: -ang + pi, seated: false, walkStride: 1.6, mouth: "openLaugh" }, { headRotY: -cos(ang) * 0.65, headRotX: 0.04, eye: "wide", mouth: "smile" }); },
  },
  {
    id: "080", num: 80, category: "FUN_DUO", name: "Pochoo runs away while Kochoo follows", isFun: true,
    kochooState: "Running", pochooState: "Running", durationMs: 3800,
    // Chase with space between them: Pochoo runs ahead on his own orbit,
    // Kochoo follows on a separate orbit behind him (different centre,
    // different depth) so the two figures never merge into one.
    evaluate: (p, t) => { const orb = p * pi * 2; const ch = orb - 1.1; return kMove({ x: 2.90 + cos(ch) * 0.28, z: 0.34 + sin(ch) * 0.20, y: abs(sin(t * 14)) * 0.14, rotY: -ch + pi, seated: false, walkStride: 1.6, mouth: "openLaugh" }, { x: 1.70 + cos(orb) * 0.28, z: 0.02 + sin(orb) * 0.20, y: abs(sin(t * 14 + 0.5)) * 0.14, rotY: -orb + pi, torsoRotX: 0.14, headRotX: -0.05, seated: false, walkStride: 1.6, eye: "wide", mouth: "openLaugh" }); },
  },
  {
    id: "081", num: 81, category: "FUN_DUO", name: "Kochoo pretends to hide behind Fun Base prop", isFun: true,
    kochooState: "Interacting", pochooState: "Observing", durationMs: 3200,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); return kMove({ x: 2.82 * s, z: -0.68 * s, y: -0.06 * s, rotY: 0.4, headRotX: 0.15, seated: s < 0.15, eye: "wink", mouth: "grin" }, { headRotY: 0.45 * s, headRotX: 0.05, eye: "normal" }, "none", "none", true); },
  },
  {
    id: "082", num: 82, category: "FUN_DUO", name: "Pochoo looks around searching for Kochoo", isFun: true,
    kochooState: "Observing", pochooState: "Observing", durationMs: 3100,
    evaluate: (p) => kMove({ x: 2.82 * pingPong(p), z: -0.66 * pingPong(p), seated: false, eye: "squint" }, { torsoRotX: 0, headRotX: -0.04, headRotY: sin(p * pi * 4) * 0.65, eye: "confused", mouth: "calm" }, "none", "none", true),
  },
  {
    id: "083", num: 83, category: "FUN_DUO", name: "Kochoo suddenly appears beside Pochoo", isFun: true,
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 3000,
    evaluate: (p) => { const pop = p > 0.35 ? 1 : 0; return kMove({ x: 0.42 * pingPong(p), z: 0.44 * pingPong(p), y: pop * 0.18 * (1 - p), rotY: 0.85, leftArmX: -1.9 * pop, rightArmX: -1.9 * pop, seated: false, mouth: "openLaugh" }, { y: pop * 0.16 * (1 - p), headRotX: -0.1, eye: pop ? "wide" : "sleepy", mouth: pop ? "surprisedO" : "calm" }, "none", pop ? "pochoo" : "none"); },
  },
  {
    id: "084", num: 84, category: "FUN_DUO", name: "Both laugh together joyfully", isFun: true,
    kochooState: "Reacting", pochooState: "Reacting", durationMs: 3000,
    evaluate: (p, t) => kMove({ headRotX: -0.2 + sin(t * 16) * 0.08, y: abs(sin(t * 11)) * 0.08, eye: "squint", mouth: "openLaugh" }, { torsoRotX: -0.05, headRotX: -0.18 + sin(t * 16) * 0.08, y: abs(sin(t * 11)) * 0.08, eye: "squint", mouth: "openLaugh" }, "none", "both"),
  },
  {
    id: "085", num: 85, category: "FUN_DUO", name: "Kochoo makes funny face and Pochoo reacts", isFun: true,
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 3000,
    evaluate: (p, t) => kMove({ rotY: 0.72, headRotZ: sin(t * 12) * 0.32, headRotX: cos(t * 9) * 0.18, eye: "wink", mouth: "funny" }, { headRotY: -0.38, headRotX: -0.05, eye: "wide", mouth: "surprisedO" }),
  },
  {
    id: "086", num: 86, category: "FUN_DUO", name: "Pochoo imitates Kochoo's funny face", isFun: true,
    kochooState: "Reacting", pochooState: "Reacting", durationMs: 3000,
    evaluate: (p, t) => kMove({ rotY: 0.65, headRotZ: 0.15, mouth: "openLaugh", eye: "squint" }, { torsoRotX: 0, headRotY: -0.35, headRotZ: sin(t * 12) * 0.32, eye: "wink", mouth: "funny" }),
  },
  {
    id: "087", num: 87, category: "FUN_DUO", name: "Kochoo adjusts white Muslim topi proudly", isFun: true,
    kochooState: "Reacting", pochooState: "Idle", durationMs: 2600,
    evaluate: (p, t) => kMove({ rightArmX: -2.75 * easeInOut(pingPong(p)), rightArmZ: 0.32, topiLift: 0.06 * abs(sin(t * 6)), eye: "squint", mouth: "grin" }, { headRotY: -0.25, headRotX: 0.08 }),
  },
  {
    id: "088", num: 88, category: "FUN_DUO", name: "Pochoo looks surprised at Kochoo's topi", isFun: true,
    kochooState: "Interacting", pochooState: "Reacting", durationMs: 2700,
    evaluate: (p) => kMove({ rightArmX: -2.6 * pingPong(p), topiLift: 0.05 * pingPong(p), rotY: 0.65, mouth: "grin" }, { headRotX: -0.14, headRotY: -0.4, eye: "wide", mouth: "surprisedO" }, "none", "pochoo"),
  },
  {
    id: "089", num: 89, category: "FUN_DUO", name: "Both perform synchronized friendly wave", isFun: true,
    kochooState: "Interacting", pochooState: "Interacting", durationMs: 2800,
    evaluate: (p, t) => kMove({ rotY: 0, rightArmX: -2.4, rightArmZ: -0.4 + sin(t * 12) * 0.38, mouth: "grin" }, { rotY: 0, torsoRotX: 0, headRotX: -0.04, rightArmX: -2.35, rightArmZ: -0.35 + sin(t * 12) * 0.38, eye: "normal", mouth: "smile" }),
  },
  {
    id: "090", num: 90, category: "FUN_DUO", name: "Kochoo pretends to fall asleep at desk", isFun: true,
    kochooState: "Idle", pochooState: "Observing", durationMs: 2800,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); return kMove({ torsoRotX: 0.25 * s, headRotX: 0.42 * s, eye: "sleepy", mouth: "yawn" }, { headRotY: -0.35 * s, headRotX: 0.04, eye: "wide" }); },
  },
  {
    id: "091", num: 91, category: "FUN_DUO", name: "Pochoo gently wakes Kochoo up", isFun: true,
    kochooState: "Reacting", pochooState: "Interacting", durationMs: 3200,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); const wake = p > 0.52 ? 1 : 0; return kMove({ torsoRotX: 0.2 * (1 - wake), headRotX: wake ? -0.15 : 0.38, eye: wake ? "wide" : "sleepy", mouth: wake ? "surprisedO" : "yawn", y: wake ? 0.1 * (1 - p) : 0 }, { x: -0.45 * s, torsoRotX: 0, headRotX: -0.04, headRotY: -0.35 * s, leftArmX: -1.4 * s - 0.3, seated: s < 0.2, eye: "normal", mouth: "smile" }); },
  },
  {
    id: "092", num: 92, category: "FUN_DUO", name: "Kochoo performs playful spinning dance", isFun: true,
    kochooState: "Dancing", pochooState: "Observing", durationMs: 3000,
    evaluate: (p) => { const m = easeInOut(pingPong(p)); return kMove({ x: 2.55 * m, z: 0.16 * m, rotY: p * pi * 4, y: 0.12 * pingPong(p), leftArmX: -1.7, rightArmX: -1.7, seated: m < 0.1, mouth: "openLaugh" }, { headRotY: 0.48 * m, mouth: "smile" }, "none", "kochoo"); },
  },
  {
    id: "093", num: 93, category: "FUN_DUO", name: "Pochoo copies Kochoo's spinning dance", isFun: true,
    kochooState: "Dancing", pochooState: "Dancing", durationMs: 3200,
    evaluate: (p) => { const m = easeInOut(pingPong(p)); return kMove({ x: 2.55 * m, z: 0.15 * m, rotY: p * pi * 4, y: 0.12 * pingPong(p), seated: m < 0.1, mouth: "openLaugh" }, { x: 2.10 * m, z: 0.12 * m, rotY: p * pi * 4, y: 0.12 * pingPong(p), torsoRotX: 0, headRotX: 0, leftArmX: -1.65, rightArmX: -1.65, seated: m < 0.1, eye: "normal", mouth: "openLaugh" }, "none", "both"); },
  },
  {
    id: "094", num: 94, category: "FUN_DUO", name: "Both perform celebratory Fun Base dance", isFun: true,
    kochooState: "Celebrating", pochooState: "Celebrating", durationMs: 3400,
    evaluate: (p, t) => { const m = easeInOut(pingPong(p)); return kMove({ x: 2.52 * m, z: 0.18 * m, y: abs(sin(t * 9)) * 0.16, torsoRotZ: sin(t * 7) * 0.15, leftArmX: -2.2, rightArmX: -2.2, seated: m < 0.1, eye: "squint", mouth: "openLaugh" }, { x: 2.12 * m, z: 0.14 * m, y: abs(sin(t * 9)) * 0.16, torsoRotX: 0, torsoRotZ: -sin(t * 7) * 0.15, headRotX: -0.04, leftArmX: -2.2, rightArmX: -2.2, seated: m < 0.1, eye: "squint", mouth: "openLaugh" }, "none", "both"); },
  },
  {
    id: "095", num: 95, category: "FUN_DUO", name: "Kochoo acts busy while Pochoo seeks attention", isFun: true,
    kochooState: "Working", pochooState: "Interacting", durationMs: 3100,
    evaluate: (p, t) => kMove({ headRotX: 0.25, leftArmX: -0.82 + sin(t * 16) * 0.18, rightArmX: -0.82 - sin(t * 16) * 0.18 }, { torsoRotX: 0, headRotY: -0.45, headRotX: -0.05, rightArmX: -2.4, rightArmZ: -0.4 + sin(t * 12) * 0.35, eye: "normal", mouth: "funny" }),
  },
  {
    id: "096", num: 96, category: "FUN_DUO", name: "Pochoo playfully taps Kochoo's shoulder", isFun: true,
    kochooState: "Reacting", pochooState: "Interacting", durationMs: 3300,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); return kMove({ headRotY: p > 0.45 ? 0.85 : 0.05, eye: p > 0.45 ? "wide" : "normal", mouth: p > 0.45 ? "surprisedO" : "smile" }, { x: -0.45 * s, leftArmX: -1.45 * s - 0.35, headRotY: -0.45 * s, headRotX: 0, seated: s < 0.2, eye: "wink", mouth: "grin" }); },
  },
  {
    id: "097", num: 97, category: "FUN_DUO", name: "Kochoo turns around with exaggerated surprise", isFun: true,
    kochooState: "Reacting", pochooState: "Observing", durationMs: 2800,
    evaluate: (p) => { const s = pingPong(p); return kMove({ y: 0.24 * s, rotY: 1.0 * s, leftArmX: -1.8 * s, rightArmX: -1.8 * s, eye: "wide", mouth: "surprisedO" }, { headRotY: -0.3, eye: "normal", mouth: "openLaugh" }, "none", "kochoo"); },
  },
  {
    id: "098", num: 98, category: "FUN_DUO", name: "Both perform funny side-to-side sway dance", isFun: true,
    kochooState: "Dancing", pochooState: "Dancing", durationMs: 3200,
    evaluate: (p, t) => { const sway = sin(t * 7) * 0.28; const m = easeInOut(pingPong(p)); return kMove({ x: 2.48 * m + sway * 0.35, z: 0.18 * m, torsoRotZ: sway, headRotZ: -sway * 0.5, seated: false, mouth: "grin" }, { x: 2.08 * m + sway * 0.35, z: 0.14 * m, torsoRotX: 0, torsoRotZ: sway, headRotZ: -sway * 0.5, headRotX: 0, seated: false, eye: "normal", mouth: "grin" }); },
  },
  {
    id: "099", num: 99, category: "FUN_DUO", name: "Coordinated happy jump high-five", isFun: true,
    kochooState: "Celebrating", pochooState: "Celebrating", durationMs: 3000,
    evaluate: (p) => { const s = easeInOut(pingPong(p)); return kMove({ x: 0.35 * s, y: 0.35 * sin(p * pi), rotY: 0.7 * s, rightArmX: -2.4 * s, eye: "squint", mouth: "openLaugh" }, { x: -0.35 * s, y: 0.35 * sin(p * pi), rotY: -0.7 * s, torsoRotX: 0, headRotX: -0.05, leftArmX: -2.4 * s, eye: "squint", mouth: "openLaugh" }, "none", "both"); },
  },
  {
    id: "100", num: 100, category: "FUN_DUO", name: "Both return cheerfully to workstations", isFun: false,
    kochooState: "Returning to Work", pochooState: "Returning to Work", durationMs: 2800,
    evaluate: (p) => { const rem = 1 - easeInOut(p); return kMove({ x: 1.15 * rem, rotY: 0.16 + 0.5 * rem, seated: p > 0.45, walkStride: rem > 0.15 ? 0.8 : 0, mouth: "grin" }, { x: 0.75 * rem, rotY: -0.2 - 0.4 * rem, torsoRotX: 0.1 * p, headRotX: 0.26 * p, seated: p > 0.45, walkStride: rem > 0.15 ? 0.8 : 0, mouth: "smile" }); },
  },
];

export const ANIMATION_BY_ID: Record<string, AnimDefinition> = Object.fromEntries(
  ANIMATIONS_INVENTORY.map((a) => [a.id, a])
);

export function getWorkAnimationsForPortal(portal: string): AnimDefinition[] {
  if (portal === "doctor") return ANIMATIONS_INVENTORY.filter((a) => a.category === "DOCTOR");
  if (portal === "lab") return ANIMATIONS_INVENTORY.filter((a) => a.category === "LAB");
  if (portal === "pharmacy") return ANIMATIONS_INVENTORY.filter((a) => a.category === "PHARMACY");
  return ANIMATIONS_INVENTORY.filter((a) => a.category === "RECEPTION");
}

export function getFunAnimations(): AnimDefinition[] {
  return ANIMATIONS_INVENTORY.filter((a) => a.category === "FUN_DUO");
}
