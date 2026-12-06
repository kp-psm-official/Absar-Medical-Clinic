"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ANIMATION_BY_ID,
  ANIMATIONS_INVENTORY,
  getFunAnimations,
  getWorkAnimationsForPortal,
  type AnimCategory,
  type AnimDefinition,
} from "@/lib/kochoo-pochoo-animations";
import {
  DEFAULT_MUSE_PREFS,
  detectWorkflowEventFromQuery,
  KOCHOO_MESSAGES,
  MUSE_PORTAL_CONFIG,
  MUSE_STORAGE_KEY,
  pickNextAutonomousAnimation,
  playMuseChime,
  POCHOO_MESSAGES,
  STAFF_BY_PORTAL,
  STAFF_TEAM,
  VISIT_STORY_STEPS,
  type MusePortal,
  type MusePreferences,
  type StaffRoleId,
} from "@/lib/muse-config";
import KochooPochooPhotoStage, { type PhotoDisplay } from "@/components/KochooPochooPhotoStage";
import {
  portalScene,
  sceneForAnimId,
  VISIT_STORY_SCENES,
} from "@/lib/kochoo-pochoo-scenes";
import type { DragWorldOffsets } from "@/components/ClinicDual3DScene";
import type { TickerTaskItem } from "@/lib/ticker";

const ClinicDual3DScene = dynamic(() => import("@/components/ClinicDual3DScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-amc-navy/60 bg-transparent">
      Loading 3D stage…
    </div>
  ),
});

const DRAG_STORAGE_KEY = "amc-kp-stage-drag-v1";
const ZERO_OFFSETS: DragWorldOffsets = { kx: 0, ky: 0, px: 0, py: 0 };

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

// Small drawn cartoon figure for the "Meet the clinic team" strip — the
// SAME moveable 3D characters as on the stage, drawn small straight
// onto the page. NO photo, NO framed portrait card: just the figure plus
// plain text (name, role, duty). All staff share the doctor's face (the
// user's rule: same face, different outfit per role); Pochoo keeps his
// own face (wavy hair, light-blue shalwar kameez). No stethoscope anywhere
// in the default appearance.
function TeamFigure({ role }: { role: StaffRoleId | "pochoo" }) {
  const isPochoo = role === "pochoo";
  const skin = isPochoo ? "#f6c2a6" : "#f6b194";
  const outfit =
    role === "receptionist" || role === "admin"
      ? "#15324b"
      : isPochoo
        ? "#a9cdea"
        : "#f8fafc";
  const legs = isPochoo ? "#a9cdea" : role === "doctor" ? "#087f5b" : "#15324b";
  return (
    <svg viewBox="0 0 72 96" className="w-14 h-[4.5rem] mx-auto select-none" aria-hidden="true">
      {/* legs */}
      <rect x="26" y="78" width="8" height="16" rx="3" fill={legs} stroke="#15324b" strokeWidth="1" />
      <rect x="38" y="78" width="8" height="16" rx="3" fill={legs} stroke="#15324b" strokeWidth="1" />
      {/* torso in the role outfit */}
      <rect x="20" y="48" width="32" height="32" rx="8" fill={outfit} stroke="#15324b" strokeWidth="1" />
      {role === "pharmacist" && (
        <rect x="24" y="52" width="24" height="26" rx="4" fill="#087f5b" />
      )}
      {/* arms */}
      <rect x="12" y="52" width="7" height="22" rx="3.5" fill={outfit} stroke="#15324B" strokeWidth="1" />
      <rect x="53" y="52" width="7" height="22" rx="3.5" fill={outfit} stroke="#15324B" strokeWidth="1" />
      {/* AMC badge on the chest */}
      <circle cx="47" cy="58" r="4.5" fill="#087f5b" />
      <path d="M47 55.5 v5 M44.5 58 h5" stroke="#ffffff" strokeWidth="1.6" />
      {/* head — the doctor's face for every staff member, Pochoo's own face */}
      <circle cx="36" cy="26" r="17" fill={skin} stroke="#15324B" strokeWidth="1" />
      {isPochoo ? (
        <path d="M18 28 Q15 6 36 7 Q57 6 54 28 Q51 15 36 15 Q21 15 18 28 z" fill="#2a211c" />
      ) : (
        <path d="M19 26 a17 17 0 0 1 34 0 l0 -3 -34 0 z" fill="#23201d" />
      )}
      {/* beard + moustache (the doctor's trimmed beard, for every staff
          member): jaw strips and chin below the smile, moustache above it,
          so the smile stays visible on skin */}
      <path d="M21 29 q-1 7 3 11 l3 -1 q-2 -5 -1 -9 z" fill="#241c18" />
      <path d="M51 29 q1 7 -3 11 l-3 -1 q2 -5 1 -9 z" fill="#241c18" />
      <path d="M28 39 q8 5 16 0 l-1 4 q-7 3 -14 0 z" fill="#241c18" />
      <path d="M29 31 q7 -3 14 0 l-2 3 q-5 -2 -10 0 z" fill="#241c18" />
      <path d="M34 40 l4 0 l-2 3 z" fill="#241c18" />
      {/* brows, eyes, smile */}
      <path d="M27 20 l7 -1 M38 19 l7 1" stroke="#3a2e2a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="30" cy="25" r="1.9" fill="#111827" />
      <circle cx="42" cy="25" r="1.9" fill="#111827" />
      <path d="M31 33 q5 4 10 0" fill="none" stroke="#3e2723" strokeWidth="1.5" strokeLinecap="round" />
      {/* lab goggles over the eyes */}
      {role === "labtech" && (
        <g>
          <circle cx="30" cy="25" r="4.6" fill="#bae6fd" opacity="0.55" stroke="#0284c7" strokeWidth="1.2" />
          <circle cx="42" cy="25" r="4.6" fill="#bae6fd" opacity="0.55" stroke="#0284c7" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}

function WorkflowParamObserver({
  portal,
  onEvent,
}: {
  portal: MusePortal;
  onEvent: (sig: { key: string; animId: string; kochooLine: string; pochooLine?: string }) => void;
}) {
  const searchParams = useSearchParams();
  const lastKeyRef = useRef<string>("");

  useEffect(() => {
    const ev = detectWorkflowEventFromQuery(portal, searchParams);
    if (ev && ev.key !== lastKeyRef.current) {
      lastKeyRef.current = ev.key;
      onEvent(ev);
    }
  }, [portal, searchParams, onEvent]);

  return null;
}

export default function RoleMuseMascot({
  portal,
  variant = "floating",
  tasks = null,
}: {
  portal: MusePortal;
  variant?: "floating" | "welcome";
  tasks?: TickerTaskItem[] | null;
}) {
  const [prefs, setPrefs] = useState<MusePreferences>(DEFAULT_MUSE_PREFS);
  const [osReducedMotion, setOsReducedMotion] = useState(false);

  const initialDefaultId = portal === "doctor" ? "028" : portal === "lab" ? "051" : portal === "pharmacy" ? "063" : "001";
  const [activeAnimId, setActiveAnimId] = useState<string>(initialDefaultId);
  const [animStartedAt, setAnimStartedAt] = useState<number>(() => Date.now());
  const [drawerTab, setDrawerTab] = useState<AnimCategory | "ALL">("ALL");

  const [dragOffsets, setDragOffsets] = useState<DragWorldOffsets>(ZERO_OFFSETS);
  const [draggingTarget, setDraggingTarget] = useState<"kochoo" | "pochoo" | "duo" | null>(null);

  // Stage mode: "photo" is the DEFAULT — the animated photo itself (the
  // real illustrated doctor and patient, both in one frame, moving
  // smoothly like a video). "3d" keeps the moveable 3D characters
  // behind a toggle so they can be restored. The user said the 3D
  // figures still look totally different from her animated photo.
  const STAGE_MODE_KEY = "amc-kp-stage-mode-v1";
  const [stageMode, setStageMode] = useState<"photo" | "3d">(() => {
    if (typeof window === "undefined") return "photo";
    try {
      return window.localStorage.getItem(STAGE_MODE_KEY) === "3d" ? "3d" : "photo";
    } catch {
      return "photo";
    }
  });
  // What the photo stage shows: the portal's own scene first, then the
  // animated GIF. Story steps, taps and Duo Fun switch it (see below).
  const [photoDisplay, setPhotoDisplay] = useState<PhotoDisplay>(() => ({
    type: "still",
    key: portalScene(portal),
  }));
  const photoRevertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const photoIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [kochooSpeech, setKochooSpeech] = useState("");
  const [pochooSpeech, setPochooSpeech] = useState("");

  const animEndsAtRef = useRef<number>(0);
  const queuedAnimRef = useRef<AnimDefinition | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // "Visit Story" player: the full clinic workflow in order — Reception,
  // Doctor, Lab, Reception (payment + receipt), Pharmacy, Admin — with
  // Pochoo the patient beside a different staff member at every step.
  const storyPlayingRef = useRef<boolean>(false);
  const storyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [storyPlaying, setStoryPlaying] = useState<boolean>(false);
  const [storyStep, setStoryStep] = useState<number>(0);
  const [storyStaff, setStoryStaff] = useState<StaffRoleId>(STAFF_BY_PORTAL[portal]);
  const lastAnimIdRef = useRef<string>(initialDefaultId);
  const recentIdsRef = useRef<string[]>([initialDefaultId]);
  const lastKLineRef = useRef<string>("");
  const lastPLineRef = useRef<string>("");
  const kSpeechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pSpeechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevCountsRef = useRef<Record<string, number>>({});

  const latestOffsetsRef = useRef<DragWorldOffsets>(dragOffsets);
  latestOffsetsRef.current = dragOffsets;
  const lastTapRef = useRef<Record<string, number>>({});
  const singleTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const dragSessionRef = useRef<{
    target: "kochoo" | "pochoo" | "duo";
    startX: number;
    startY: number;
    initOffsets: DragWorldOffsets;
    hasMoved: boolean;
  } | null>(null);

  const config = MUSE_PORTAL_CONFIG[portal] || MUSE_PORTAL_CONFIG.dashboard;
  const animationsOn = prefs.animationsEnabled && !osReducedMotion;
  const activeDef = ANIMATION_BY_ID[activeAnimId] || ANIMATIONS_INVENTORY[0];

  // The staff member on duty right now: the portal's staff normally, the
  // story step's staff while the Visit Story plays. Pochoo the patient is
  // always beside them — never a staff member alone, never the patient alone.
  const staffOnDuty = storyPlaying ? STAFF_TEAM[storyStaff] : STAFF_TEAM[STAFF_BY_PORTAL[portal]];

  // Load persisted preferences & session drag positions
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setOsReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);

    try {
      const raw = window.localStorage.getItem(MUSE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MusePreferences>;
        setPrefs({
          soundEnabled: Boolean(parsed.soundEnabled),
          animationsEnabled:
            parsed.animationsEnabled !== undefined ? Boolean(parsed.animationsEnabled) : true,
          drawerOpen: Boolean(parsed.drawerOpen),
        });
      }
      const rawDrag = window.sessionStorage.getItem(DRAG_STORAGE_KEY);
      if (rawDrag) {
        const d = JSON.parse(rawDrag) as Partial<DragWorldOffsets>;
        if (typeof d.kx === "number" && typeof d.ky === "number" && typeof d.px === "number" && typeof d.py === "number") {
          setDragOffsets({ kx: d.kx, ky: d.ky, px: d.px, py: d.py });
        }
      }
    } catch {
      /* ignore */
    }
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  function updatePrefs(patch: Partial<MusePreferences>) {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(MUSE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const persistOffsets = useCallback((next: DragWorldOffsets) => {
    try {
      window.sessionStorage.setItem(DRAG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const sayKochoo = useCallback((line?: string, displayMs = 2900) => {
    if (kSpeechTimerRef.current) clearTimeout(kSpeechTimerRef.current);
    let chosen = line;
    if (!chosen) {
      const opts = KOCHOO_MESSAGES.filter((m) => m !== lastKLineRef.current);
      chosen = opts[Math.floor(Math.random() * opts.length)] || KOCHOO_MESSAGES[0];
    }
    lastKLineRef.current = chosen;
    setKochooSpeech(chosen);
    kSpeechTimerRef.current = setTimeout(() => setKochooSpeech(""), displayMs);
  }, []);

  const sayPochoo = useCallback((line?: string, displayMs = 2900) => {
    if (pSpeechTimerRef.current) clearTimeout(pSpeechTimerRef.current);
    let chosen = line;
    if (!chosen) {
      const opts = POCHOO_MESSAGES.filter((m) => m !== lastPLineRef.current);
      chosen = opts[Math.floor(Math.random() * opts.length)] || POCHOO_MESSAGES[0];
    }
    lastPLineRef.current = chosen;
    setPochooSpeech(chosen);
    pSpeechTimerRef.current = setTimeout(() => setPochooSpeech(""), displayMs);
  }, []);

  const playAnimation = useCallback(
    (def: AnimDefinition, opts?: { kochooLine?: string; pochooLine?: string; playSound?: boolean; speechMs?: number }) => {
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
      lastAnimIdRef.current = def.id;
      recentIdsRef.current = [...recentIdsRef.current.slice(-5), def.id];

      setActiveAnimId(def.id);
      const now = Date.now();
      setAnimStartedAt(now);
      animEndsAtRef.current = now + def.durationMs;
      queuedAnimRef.current = null;

      if (opts?.kochooLine) sayKochoo(opts.kochooLine, opts.speechMs);
      if (opts?.pochooLine) sayPochoo(opts.pochooLine, opts.speechMs);
      if (opts?.playSound) playMuseChime(def.id, prefs.soundEnabled);

      finishTimerRef.current = setTimeout(() => {
        if (queuedAnimRef.current) {
          const nextQ = queuedAnimRef.current;
          queuedAnimRef.current = null;
          playAnimation(nextQ);
        }
      }, def.durationMs);
    },
    [prefs.soundEnabled, sayKochoo, sayPochoo]
  );

  const playAnimById = useCallback(
    (id: string, opts?: { kochooLine?: string; pochooLine?: string; playSound?: boolean }) => {
      const def = ANIMATION_BY_ID[id] || ANIMATIONS_INVENTORY[0];
      playAnimation(def, opts);
    },
    [playAnimation]
  );

  // "Visit Story" player: plays VISIT_STORY_STEPS in order, each for at
  // least 3.2 seconds, so every action and line can be read and seen instead
  // of flashing past. The animation holds its end pose for the extra time.
  // Each step also swaps the staff member on duty (Receptionist, Doctor,
  // Lab Technician, Pharmacist, Admin) — Pochoo is beside them in every step.
  const stopStory = useCallback(() => {
    if (storyTimerRef.current) clearTimeout(storyTimerRef.current);
    storyTimerRef.current = null;
    storyPlayingRef.current = false;
    setStoryPlaying(false);
    setStoryStep(0);
    setStoryStaff(STAFF_BY_PORTAL[portal]);
    // Photo stage: back to the animated GIF once the story ends.
    setPhotoDisplay({ type: "gif", key: "story" });
  }, [portal]);

  const playStoryStep = useCallback(
    (index: number) => {
      if (index >= VISIT_STORY_STEPS.length) {
        stopStory();
        return;
      }
      const step = VISIT_STORY_STEPS[index];
      setStoryStep(index + 1);
      setStoryStaff(step.staff);
      // Photo stage: the scene for this step of the visit.
      setPhotoDisplay({ type: "still", key: VISIT_STORY_SCENES[index] || "together" });
      const def = ANIMATION_BY_ID[step.animId] || ANIMATIONS_INVENTORY[0];
      // At least 3,200 ms per step, so each beat is readable (total ~38 s);
      // the speech lines stay up for the whole step. The previous version
      // used a 3,000 ms floor but was still measured at ~1.5–2 s per step,
      // so the floor is now 3,200 ms with a margin.
      const stepMs = Math.max(def.durationMs, 3200);
      playAnimation(def, { kochooLine: step.kochooLine, pochooLine: step.pochooLine, speechMs: stepMs });
      storyTimerRef.current = setTimeout(() => playStoryStep(index + 1), stepMs);
    },
    [playAnimation, stopStory]
  );

  const startStory = useCallback(() => {
    stopStory();
    storyPlayingRef.current = true;
    setStoryPlaying(true);
    setStoryStep(0);
    setStoryStaff(VISIT_STORY_STEPS[0].staff);
    playStoryStep(0);
  }, [playStoryStep, stopStory]);

  // Photo stage: open on the portal's own scene, then after 5 s crossfade
  // to the animated GIF (the animated photo, moving like a video) — unless
  // the Visit Story is playing. Any tap, story step or Duo Fun overrides
  // this and the GIF comes back when the moment ends.
  useEffect(() => {
    if (stageMode !== "photo") return;
    setPhotoDisplay({ type: "still", key: portalScene(portal) });
    if (photoIdleTimerRef.current) clearTimeout(photoIdleTimerRef.current);
    photoIdleTimerRef.current = setTimeout(() => {
      if (!storyPlayingRef.current) setPhotoDisplay({ type: "gif", key: "story" });
    }, 5000);
    return () => {
      if (photoIdleTimerRef.current) clearTimeout(photoIdleTimerRef.current);
    };
  }, [portal, stageMode]);

  // Stop a running story if the component unmounts mid-story
  useEffect(() => {
    return () => {
      if (storyTimerRef.current) clearTimeout(storyTimerRef.current);
    };
  }, []);

  // Autonomous Animation Scheduler (2,000–3,000 ms, pauses on hidden tab, respects longer sequences)
  useEffect(() => {
    if (!animationsOn) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    function scheduleNext() {
      const intervalMs = 2000 + Math.floor(Math.random() * 1001);
      timer = setTimeout(() => {
        if (!alive) return;
        if (storyPlayingRef.current) {
          // Never interrupt the Visit Story mid-scene — just wait for it
          scheduleNext();
          return;
        }
        if (typeof document !== "undefined" && document.visibilityState === "hidden") {
          scheduleNext();
          return;
        }
        if (draggingTarget) {
          scheduleNext();
          return;
        }

        const next = pickNextAutonomousAnimation(portal, lastAnimIdRef.current, recentIdsRef.current);
        if (Date.now() < animEndsAtRef.current) {
          // Do not interrupt longer active animation — queue for seamless transition
          queuedAnimRef.current = next;
        } else {
          // Spontaneous occasional short speech bubble (~28% chance)
          const showBubble = Math.random() < 0.28;
          playAnimation(next, {
            kochooLine: showBubble && next.kochooState !== "Idle" ? undefined : undefined,
          });
          if (showBubble) {
            if (next.isFun && Math.random() < 0.5) sayPochoo();
            else sayKochoo();
          }
        }
        scheduleNext();
      }, intervalMs);
    }

    scheduleNext();
    const onVis = () => {
      if (document.visibilityState === "visible") {
        animEndsAtRef.current = Date.now();
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [animationsOn, draggingTarget, portal, playAnimation, sayKochoo, sayPochoo]);

  // Real ticker transitions trigger workflow-appropriate actions cleanly
  useEffect(() => {
    if (!tasks) return;
    if (storyPlayingRef.current) return; // never interrupt the Visit Story
    const nextMap: Record<string, number> = {};
    for (const t of tasks) nextMap[t.id] = t.count;
    const prev = prevCountsRef.current;
    const hasPrev = Object.keys(prev).length > 0;
    if (hasPrev) {
      if (portal === "lab" && (nextMap["lab-proc"] || 0) > (prev["lab-proc"] || 0)) {
        playAnimById("056", { kochooLine: "Let's get to work!" });
        setPhotoDisplay({ type: "still", key: "lab" });
      } else if (portal === "doctor" && (nextMap["doc-rev"] || 0) > (prev["doc-rev"] || 0)) {
        playAnimById("045", { kochooLine: "Back to work!" });
        setPhotoDisplay({ type: "still", key: "consult" });
      } else if (portal === "pharmacy" && (nextMap["pharm-q"] || 0) > (prev["pharm-q"] || 0)) {
        playAnimById("070", { kochooLine: "Come on, Pochoo!" });
        setPhotoDisplay({ type: "still", key: "pharmacy" });
      }
    }
    prevCountsRef.current = nextMap;
  }, [tasks, portal, playAnimById]);

  const singleTapKochoo = useCallback(() => {
    stopStory();
    const pool = ["008", "019", "024", "048", "076", "087", "089"];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    playAnimById(pick, { playSound: true });
    setPhotoDisplay({ type: "still", key: sceneForAnimId(pick, portal) });
    sayKochoo();
  }, [playAnimById, sayKochoo, stopStory, portal]);

  const doubleTapKochoo = useCallback(() => {
    stopStory();
    const pool = ["077", "079", "085", "088", "092", "094", "099"];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    playAnimById(pick, { playSound: true });
    setPhotoDisplay({ type: "still", key: sceneForAnimId(pick, portal) });
    sayKochoo("Come on, Pochoo!");
  }, [playAnimById, sayKochoo, stopStory, portal]);

  const singleTapPochoo = useCallback(() => {
    stopStory();
    const pool = ["084", "089", "091", "096"];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    playAnimById(pick, { playSound: true });
    setPhotoDisplay({ type: "still", key: sceneForAnimId(pick, portal) });
    sayPochoo();
  }, [playAnimById, sayPochoo, stopStory, portal]);

  const doubleTapPochoo = useCallback(() => {
    stopStory();
    const pool = ["077", "080", "086", "093", "096"];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    playAnimById(pick, { playSound: true });
    setPhotoDisplay({ type: "still", key: sceneForAnimId(pick, portal) });
    sayPochoo("Kochooooo!");
  }, [playAnimById, sayPochoo, stopStory, portal]);

  const triggerDuoFun = useCallback(() => {
    stopStory();
    const fun = getFunAnimations();
    const pick = fun[Math.floor(Math.random() * fun.length)];
    playAnimation(pick, { playSound: true });
    // Photo stage: Duo Fun plays the full animated visit story GIF.
    setPhotoDisplay({ type: "gif", key: "extended" });
    sayKochoo();
    sayPochoo();
  }, [playAnimation, sayKochoo, sayPochoo, stopStory]);

  // Pointer Drag + Single/Double-Tap Handler across Work & Fun Base
  function startDragInteraction(target: "kochoo" | "pochoo" | "duo", e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture?.(e.pointerId);

    dragSessionRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      initOffsets: { ...latestOffsetsRef.current },
      hasMoved: false,
    };

    function onMove(ev: PointerEvent) {
      const ds = dragSessionRef.current;
      if (!ds) return;
      const dxPx = ev.clientX - ds.startX;
      const dyPx = ev.clientY - ds.startY;
      if (!ds.hasMoved && Math.hypot(dxPx, dyPx) > 6) {
        ds.hasMoved = true;
        setDraggingTarget(ds.target);
        // Photo stage: dragging plays the walk animation.
        if (photoRevertTimerRef.current) clearTimeout(photoRevertTimerRef.current);
        setPhotoDisplay({ type: "gif", key: "walk" });
      }
      if (ds.hasMoved) {
        const dxW = dxPx / 95;
        const dyW = -dyPx / 95;
        const init = ds.initOffsets;
        let next: DragWorldOffsets;
        if (ds.target === "kochoo") {
          next = {
            ...init,
            kx: clamp(init.kx + dxW, -0.75, 3.2),
            ky: clamp(init.ky + dyW, -0.1, 0.72),
          };
        } else if (ds.target === "pochoo") {
          next = {
            ...init,
            px: clamp(init.px + dxW, -1.7, 2.2),
            py: clamp(init.py + dyW, -0.1, 0.72),
          };
        } else {
          next = {
            kx: clamp(init.kx + dxW, -0.75, 3.2),
            ky: clamp(init.ky + dyW, -0.1, 0.72),
            px: clamp(init.px + dxW, -1.7, 2.2),
            py: clamp(init.py + dyW, -0.1, 0.72),
          };
        }
        latestOffsetsRef.current = next;
        setDragOffsets(next);
      }
    }

    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      try {
        el.releasePointerCapture?.(ev.pointerId);
      } catch {
        /* ignore */
      }

      const ds = dragSessionRef.current;
      dragSessionRef.current = null;
      setDraggingTarget(null);
      if (!ds) return;

      if (ds.hasMoved) {
        persistOffsets(latestOffsetsRef.current);
        // Photo stage: back to the animated GIF shortly after the drag ends.
        if (photoRevertTimerRef.current) clearTimeout(photoRevertTimerRef.current);
        photoRevertTimerRef.current = setTimeout(() => {
          if (!storyPlayingRef.current) setPhotoDisplay({ type: "gif", key: "story" });
        }, 2500);
        return;
      }

      // Tap / Double-tap disambiguation
      const now = performance.now();
      const prev = lastTapRef.current[ds.target] || 0;
      if (now - prev < 270) {
        const tId = singleTimersRef.current[ds.target];
        if (tId) clearTimeout(tId);
        lastTapRef.current[ds.target] = 0;

        if (ds.target === "kochoo") doubleTapKochoo();
        else if (ds.target === "pochoo") doubleTapPochoo();
        else triggerDuoFun();
        return;
      }

      lastTapRef.current[ds.target] = now;
      singleTimersRef.current[ds.target] = setTimeout(() => {
        if (ds.target === "kochoo") singleTapKochoo();
        else if (ds.target === "pochoo") singleTapPochoo();
        else triggerDuoFun();
      }, 250);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  const drawerAnimations = useMemo(() => {
    if (drawerTab === "ALL") return ANIMATIONS_INVENTORY;
    return ANIMATIONS_INVENTORY.filter((a) => a.category === drawerTab);
  }, [drawerTab]);

  const workCount = useMemo(() => getWorkAnimationsForPortal(portal).length, [portal]);
  const hasDragged =
    dragOffsets.kx !== 0 || dragOffsets.ky !== 0 || dragOffsets.px !== 0 || dragOffsets.py !== 0;

  return (
    <div
      className={`no-print ${
        variant === "welcome"
          ? "bg-gradient-to-br from-amc-light/70 via-white to-emerald-50 border border-emerald-200 rounded-2xl p-4 shadow-sm"
          : "bg-transparent border border-emerald-200/80 rounded-2xl px-3 py-2 shadow-sm"
      }`}
    >
      <Suspense fallback={null}>
        <WorkflowParamObserver
          portal={portal}
          onEvent={(sig) => {
            // Never interrupt the Visit Story mid-scene.
            if (storyPlayingRef.current) return;
            playAnimById(sig.animId, {
              kochooLine: sig.kochooLine,
              pochooLine: sig.pochooLine,
              playSound: true,
            });
          }}
        />
      </Suspense>

      {/* Top Stage Header Bar: Title, Work/Fun Base Legend, State Machine Badge & Interactive Controls (NO minimize/hide) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-emerald-100">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold text-amc-navy">{config.title}</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
            #{activeDef.id} &middot; {activeDef.kochooState}
          </span>
          <span className="hidden md:inline text-[11px] text-slate-600 truncate">
            {storyPlaying && storyStep > 0
              ? `Story ${storyStep}/${VISIT_STORY_STEPS.length} — ${VISIT_STORY_STEPS[storyStep - 1]?.label}`
              : activeDef.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onPointerDown={(e) => startDragInteraction("duo", e)}
            title="Drag here to move BOTH Kochoo and Pochoo together!"
            className={`touch-none select-none px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition ${
              draggingTarget === "duo"
                ? "bg-amber-500 text-white border-amber-500 cursor-grabbing"
                : "bg-amber-50 text-amber-900 border-amber-300 cursor-grab hover:bg-amber-100"
            }`}
          >
            ✥ Move Both
          </button>
          <button
            type="button"
            onClick={singleTapKochoo}
            className="bg-amc-green text-white px-2 py-0.5 rounded-lg text-[10.5px] font-bold hover:bg-amc-dark transition"
          >
            Tap {staffOnDuty.name}
          </button>
          <button
            type="button"
            onClick={singleTapPochoo}
            className="bg-amc-navy text-white px-2 py-0.5 rounded-lg text-[10.5px] font-bold hover:bg-amc-dark transition"
          >
            Tap Pochoo
          </button>
          <button
            type="button"
            onClick={triggerDuoFun}
            className="bg-emerald-600 text-white px-2 py-0.5 rounded-lg text-[10.5px] font-bold hover:bg-amc-dark transition"
          >
            Duo Fun!
          </button>
          <button
            type="button"
            onClick={storyPlaying ? stopStory : startStory}
            title="Play the full clinic visit story: Reception registers Pochoo, the Doctor consults him, the Lab tests him, Reception takes payment and prints the receipt, the Pharmacist gives his medicine, and the Admin oversees — Pochoo is beside every staff member."
            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition ${
              storyPlaying
                ? "bg-amber-500 text-white hover:bg-amber-600"
                : "bg-teal-600 text-white hover:bg-amc-dark"
            }`}
          >
            {storyPlaying ? `■ Stop Story (${storyStep}/${VISIT_STORY_STEPS.length})` : "▶ Visit Story"}
          </button>
          {hasDragged && (
            <button
              type="button"
              onClick={() => {
                setDragOffsets(ZERO_OFFSETS);
                persistOffsets(ZERO_OFFSETS);
              }}
              className="border border-slate-300 bg-white text-slate-700 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-slate-50"
            >
              Return to Stage
            </button>
          )}
          <button
            type="button"
            onClick={() => updatePrefs({ drawerOpen: !prefs.drawerOpen })}
            className="bg-emerald-50 border border-emerald-200 text-amc-navy px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-emerald-100"
          >
            {prefs.drawerOpen ? "Close Actions" : `100 Actions (${workCount}+25)`}
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
            className="border border-slate-300 bg-white text-slate-700 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-slate-50"
          >
            {animationsOn ? "Motion On" : "Motion Off"}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = stageMode === "photo" ? "3d" : "photo";
              setStageMode(next);
              try {
                window.localStorage.setItem(STAGE_MODE_KEY, next);
              } catch {
                /* ignore */
              }
            }}
            title={
              stageMode === "photo"
                ? "Now showing the animated photo. Tap to switch back to the moveable 3D characters."
                : "Now showing the moveable 3D characters. Tap to switch back to the animated photo."
            }
            className="border border-slate-300 bg-white text-slate-700 px-2 py-0.5 rounded-lg text-[10px] font-bold hover:bg-slate-50"
          >
            {stageMode === "photo" ? "3D view" : "Photo view"}
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
            title="Sound effects (muted by default)"
            className="border border-slate-300 bg-white text-slate-700 px-2 py-0.5 rounded-lg text-[10.5px] font-bold hover:bg-slate-50"
          >
            {prefs.soundEnabled ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      {/* Work Base / Fun Base Labels & Speech Bubbles */}
      <div className="relative w-full h-[205px] sm:h-[235px] bg-transparent overflow-hidden">
        <div className="absolute top-1.5 left-2 z-10 pointer-events-none flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amc-navy/85 text-white">
            {config.workBaseLabel}
          </span>
        </div>
        <div className="absolute top-1.5 right-2 z-10 pointer-events-none hidden sm:flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amc-green/85 text-white">
            {config.funBaseLabel}
          </span>
        </div>

        {/* Speech Bubbles (brief, disappear automatically) */}
        {kochooSpeech && (
          <div className="absolute top-8 left-3 sm:left-8 z-20 bg-white/95 border-2 border-amc-green text-amc-navy shadow-md rounded-xl px-2.5 py-1 text-xs font-extrabold pointer-events-none">
            <span className="text-amc-green mr-1">{staffOnDuty.name}:</span>
            {kochooSpeech}
          </div>
        )}
        {pochooSpeech && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 bg-white/95 border-2 border-amc-navy text-amc-navy shadow-md rounded-xl px-2.5 py-1 text-xs font-extrabold pointer-events-none">
            <span className="text-sky-700 mr-1">Pochoo:</span>
            {pochooSpeech}
          </div>
        )}

        {/* The stage: by default the ANIMATED PHOTO (the real illustrated
            doctor and patient, both in one frame, moving like a video).
            The moveable 3D characters are still there behind the
            "3D view" toggle. */}
        {stageMode === "photo" ? (
          <KochooPochooPhotoStage
            display={photoDisplay}
            dragOffsets={dragOffsets}
            animated={animationsOn}
            onStartDragKochoo={(e) => startDragInteraction("kochoo", e)}
            onStartDragPochoo={(e) => startDragInteraction("pochoo", e)}
            onDoubleTapDuo={triggerDuoFun}
          />
        ) : (
          <ClinicDual3DScene
            portal={portal}
            activeAnimId={activeAnimId}
            animStartedAt={animStartedAt}
            animated={animationsOn}
            dragOffsets={dragOffsets}
            draggingTarget={draggingTarget}
            staffRole={staffOnDuty.id}
            staffName={staffOnDuty.name}
            onStartDragKochoo={(e) => startDragInteraction("kochoo", e)}
            onStartDragPochoo={(e) => startDragInteraction("pochoo", e)}
            onDoubleTapDuo={triggerDuoFun}
          />
        )}
      </div>

      {/* Meet the clinic team — every staff member with their own outfit and
          duty, and Pochoo the patient, who is beside every one of them on
          every step of the visit. Shown on the main Clinic Stage. NO framed
          portrait cards: each member is a small drawn cartoon figure (the
          same moveable cartoon characters as on the stage) with plain text
          underneath — name, role, duty. */}
      {portal === "dashboard" && (
        <div className="pt-2 mt-1 border-t border-emerald-100">
          <p className="text-[11px] font-extrabold text-amc-navy pb-1.5">
            Meet the clinic team — Pochoo visits every one of them
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
            {(
              [
                STAFF_TEAM.receptionist,
                STAFF_TEAM.doctor,
                STAFF_TEAM.labtech,
                STAFF_TEAM.pharmacist,
                STAFF_TEAM.admin,
                { id: "pochoo", name: "Pochoo", title: "Patient", duty: "Follows the whole visit with every staff member" },
              ] as const
            ).map((m) => (
              <div key={m.id} className="text-center">
                <TeamFigure role={m.id as StaffRoleId | "pochoo"} />
                <p className="text-[11px] font-extrabold text-amc-navy pt-1 leading-tight">{m.name}</p>
                <p className="text-[10px] font-bold text-amc-green leading-tight">{m.title}</p>
                <p className="text-[9.5px] text-slate-600 leading-tight pt-0.5">{m.duty}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expandable Full 100-Animation Inventory Selector Drawer */}
      {prefs.drawerOpen && (
        <div className="pt-2 mt-1 border-t border-emerald-100 space-y-2">
          <div className="flex flex-wrap gap-1">
            {(
              [
                ["ALL", "All (100)"],
                ["RECEPTION", "Reception (01–25)"],
                ["DOCTOR", "Doctor (26–50)"],
                ["LAB", "Lab (51–62)"],
                ["PHARMACY", "Pharmacy (63–75)"],
                ["FUN_DUO", "Fun & Duo (76–100)"],
              ] as const
            ).map(([cat, lbl]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setDrawerTab(cat)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition ${
                  drawerTab === cat
                    ? "bg-amc-navy text-white border-amc-navy"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 max-h-40 overflow-y-auto p-1">
            {drawerAnimations.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  stopStory();
                  playAnimById(a.id, {
                    kochooLine: a.isFun ? undefined : undefined,
                    playSound: true,
                  });
                  // Photo stage: show the scene for this animation.
                  setPhotoDisplay({ type: "still", key: sceneForAnimId(a.id, portal) });
                }}
                className={`text-left text-[10px] px-2 py-1 rounded-lg border truncate transition ${
                  activeAnimId === a.id
                    ? "bg-amc-green text-white border-amc-green font-bold"
                    : "bg-white hover:bg-amc-light border-slate-200 text-slate-700"
                }`}
                title={`#${a.id} ${a.name}`}
              >
                <span className="font-mono font-bold mr-1">#{a.id}</span>
                {a.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
