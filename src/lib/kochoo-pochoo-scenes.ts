// Kochoo & Pochoo PHOTO stage — the animated photo itself, not 3D figures.
//
// The user asked, repeatedly, to "use the animated": the stage shows the
// real illustrated doctor and patient from her approved animated photo,
// both in one frame, moving smoothly like a video. The scene images and
// the smooth animated GIFs live in the free Backblaze B2 bucket
// (amc-clinic-photos, Private) and are served through the existing
// GET /api/photo proxy — never raw B2 URLs (those return 401), never
// committed into the repo as binaries.
//
// Scenes (9 stills, one per beat of the clinic visit):
//   reception — Receptionist registers Pochoo at the desk
//   together   — doctor + patient smiling together (approved combined photo)
//   tease     — patient laughs and teases, doctor surprised
//   run       — patient runs off, doctor chases after him
//   sit       — doctor orders, patient sits obediently on the exam chair
//   lab       — Lab Technician does the tests
//   pharmacy  — Pharmacist hands over medicine + receipt
//   complete  — visit complete, both wave goodbye
//   consult   — doctor consults the seated patient (Doctor portal)
// GIFs (smooth, video-like motion, both in one frame):
//   story    — 5-scene animated visit (default idle loop)
//   extended — 6-frame full visit story (Duo Fun)
//   walk     — walk cycle + sitting (dragging / Move Both)
import { ANIMATION_BY_ID } from "@/lib/kochoo-pochoo-animations";
import type { MusePortal } from "@/lib/muse-config";

export type PhotoSceneKey =
  | "reception"
  | "together"
  | "tease"
  | "run"
  | "sit"
  | "lab"
  | "pharmacy"
  | "complete"
  | "consult";

export const PHOTO_SCENES: Record<PhotoSceneKey, { src: string; label: string }> = {
  reception: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-3a1bf2f26a6ce011.webp",
    label: "Reception registers Pochoo",
  },
  together: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-f0aad5a9ac311721.webp",
    label: "Kochoo & Pochoo together",
  },
  tease: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-0c6e811e432c8ba4.webp",
    label: "Pochoo teases Kochoo",
  },
  run: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-c1ee7ae226052818.webp",
    label: "Pochoo runs off, Kochoo follows",
  },
  sit: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-2274f0232450db97.webp",
    label: "Kochoo orders Pochoo to sit",
  },
  lab: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-3a954c9e819c08aa.webp",
    label: "Lab Technician does the tests",
  },
  pharmacy: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-4006a407e582ebab.webp",
    label: "Pharmacist gives the medicine",
  },
  complete: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-c04dc758e2edd9d4.webp",
    label: "Visit complete",
  },
  consult: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-b9865be30f844f19.webp",
    label: "Doctor consults Pochoo",
  },
};

export type PhotoGifKey = "story" | "extended" | "walk";

export const PHOTO_GIFS: Record<PhotoGifKey, { src: string; label: string }> = {
  story: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-4c91dd71b64452ec.gif",
    label: "Kochoo & Pochoo — the animated visit",
  },
  extended: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-716f13c834f17bab.gif",
    label: "The full visit story",
  },
  walk: {
    src: "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-3aac01e24aafdc35.gif",
    label: "Walking together",
  },
};

// One scene per Visit Story step (12 steps, same order as VISIT_STORY_STEPS).
export const VISIT_STORY_SCENES: PhotoSceneKey[] = [
  "reception", // 1 Reception registers Pochoo
  "tease", // 2 Pochoo wants attention
  "tease", // 3 Pochoo taps Kochoo's shoulder
  "tease", // 4 Kochoo turns around, surprised
  "run", // 5 Pochoo runs off, Kochoo follows
  "sit", // 6 Kochoo gives the order
  "together", // 7 Kochoo nods warmly
  "lab", // 8 Lab Technician does the tests
  "lab", // 9 Lab report is ready
  "reception", // 10 Reception takes payment and prints the receipt
  "pharmacy", // 11 Pharmacist gives the medicine
  "complete", // 12 Admin oversees — visit complete
];

// The scene a portal opens on: the staff member on duty with Pochoo.
export function portalScene(portal: MusePortal): PhotoSceneKey {
  if (portal === "doctor") return "consult";
  if (portal === "lab") return "lab";
  if (portal === "pharmacy") return "pharmacy";
  if (portal === "reception") return "reception";
  return "together";
}

// Map any of the 100 animation IDs to the photo scene that shows it.
// Special beats first, then the animation's category as a fallback.
const SCENE_BY_ANIM_ID: Partial<Record<string, PhotoSceneKey>> = {
  "013": "sit", // Kochoo gives the order
  "031": "reception", // reception work
  "045": "consult", // doctor work
  "046": "together", // warm nod / together
  "056": "lab", // lab work
  "070": "pharmacy", // pharmacy work
  "076": "together", // duo dance
  "077": "together", // duo dance
  "078": "together", // duo dance
  "079": "together", // duo dance
  "080": "run", // chase
  "095": "tease", // Pochoo wants attention
  "096": "tease", // tap on the shoulder
  "097": "tease", // surprised turn
  "100": "complete", // finale / report ready
};

export function sceneForAnimId(id: string, portal: MusePortal): PhotoSceneKey {
  const direct = SCENE_BY_ANIM_ID[id];
  if (direct) return direct;
  const def = ANIMATION_BY_ID[id];
  if (!def) return portalScene(portal);
  if (def.category === "RECEPTION") return "reception";
  if (def.category === "DOCTOR") return "consult";
  if (def.category === "LAB") return "lab";
  if (def.category === "PHARMACY") return "pharmacy";
  return "tease"; // FUN_DUO — playful teasing
}
