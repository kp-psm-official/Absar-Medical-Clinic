"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DEFAULT_MUSE_PREFS,
  detectWorkflowEventFromQuery,
  DUO_POS_STORAGE_KEY,
  DUO_SEQUENCES,
  KOCHOO_MESSAGES,
  KOCHOO_REACTIONS,
  MUSE_PORTAL_CONFIG,
  MUSE_STORAGE_KEY,
  playMuseChime,
  POCHOO_MESSAGES,
  POCHOO_REACTIONS,
  type DuoSequenceId,
  type MusePortal,
  type MusePreferences,
  type MuseReactionId,
  type PatientReactionId,
} from "@/lib/muse-config";
import type { CharacterScreenCoords } from "@/components/ClinicDual3DScene";
import type { TickerTaskItem } from "@/lib/ticker";

const ClinicDual3DScene = dynamic(() => import("@/components/ClinicDual3DScene"), {
  ssr: false,
  loading: () => null,
});

function WorkflowParamObserver({
  portal,
  onEvent,
}: {
  portal: MusePortal;
  onEvent: (sig: {
    key: string;
    reaction: Exclude<MuseReactionId, "idle">;
    patientReaction?: Exclude<PatientReactionId, "waiting">;
    duoSequence?: DuoSequenceId;
    message: string;
  }) => void;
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

function clampCoord(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function defaultCoordsForViewport(w: number, h: number): CharacterScreenCoords {
  const gap = w < 540 ? 128 : 168;
  const rightMargin = w < 540 ? 82 : 110;
  const bottomY = h - (w < 540 ? 115 : 132);
  const px = clampCoord(w - rightMargin, 90, w - 70);
  const kx = clampCoord(px - gap, 75, w - 180);
  const ky = clampCoord(bottomY, 100, h - 85);
  return { kx, ky, px, py: ky };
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

  const [coords, setCoords] = useState<CharacterScreenCoords>({
    kx: 920,
    ky: 540,
    px: 1090,
    py: 540,
  });
  const [draggingTarget, setDraggingTarget] = useState<"kochoo" | "pochoo" | "duo" | null>(null);

  const [kochooReaction, setKochooReaction] = useState<MuseReactionId>("idle");
  const [pochooReaction, setPochooReaction] = useState<PatientReactionId>("waiting");
  const [duoSequence, setDuoSequence] = useState<DuoSequenceId | null>(null);
  const [duoStartedAt, setDuoStartedAt] = useState(0);

  const [kochooSpeech, setKochooSpeech] = useState("");
  const [pochooSpeech, setPochooSpeech] = useState("");
  const [idleIndex, setIdleIndex] = useState(0);

  const kTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const duoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kSpeechRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pSpeechRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevCountsRef = useRef<Record<string, number>>({});
  const lastKIdxRef = useRef(-1);
  const lastPIdxRef = useRef(-1);
  const lastSeqIdxRef = useRef(-1);

  const lastTapTimeRef = useRef<Record<string, number>>({});
  const singleTapTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latestCoordsRef = useRef<CharacterScreenCoords>(coords);
  latestCoordsRef.current = coords;
  const dragSessionRef = useRef<{
    target: "kochoo" | "pochoo" | "duo";
    startX: number;
    startY: number;
    initCoords: CharacterScreenCoords;
    hasMoved: boolean;
  } | null>(null);

  const config = MUSE_PORTAL_CONFIG[portal] || MUSE_PORTAL_CONFIG.dashboard;
  const animationsOn = prefs.animationsEnabled && !osReducedMotion;

  // Load saved preferences, OS reduced motion, & session screen coordinates
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setOsReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);

    try {
      const rawPrefs = window.localStorage.getItem(MUSE_STORAGE_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs) as Partial<MusePreferences>;
        setPrefs({
          soundEnabled: Boolean(parsed.soundEnabled),
          animationsEnabled:
            parsed.animationsEnabled !== undefined ? Boolean(parsed.animationsEnabled) : true,
          mode: parsed.mode === "expanded" ? "expanded" : "compact",
        });
      }
    } catch {
      /* ignore */
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    let initial = defaultCoordsForViewport(w, h);
    try {
      const rawPos = window.sessionStorage.getItem(DUO_POS_STORAGE_KEY);
      if (rawPos) {
        const p = JSON.parse(rawPos) as Partial<CharacterScreenCoords>;
        if (typeof p.kx === "number" && typeof p.ky === "number" && typeof p.px === "number" && typeof p.py === "number") {
          initial = {
            kx: clampCoord(p.kx, 75, w - 75),
            ky: clampCoord(p.ky, 95, h - 85),
            px: clampCoord(p.px, 75, w - 75),
            py: clampCoord(p.py, 95, h - 85),
          };
        }
      }
    } catch {
      /* ignore */
    }
    setCoords(initial);

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      setCoords((cur) => ({
        kx: clampCoord(cur.kx, 75, nw - 75),
        ky: clampCoord(cur.ky, 95, nh - 85),
        px: clampCoord(cur.px, 75, nw - 75),
        py: clampCoord(cur.py, 95, nh - 85),
      }));
    };
    window.addEventListener("resize", onResize);

    return () => {
      mq.removeEventListener?.("change", onChange);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const persistCoords = useCallback((next: CharacterScreenCoords) => {
    try {
      window.sessionStorage.setItem(DUO_POS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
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

  const sayKochoo = useCallback((text: string) => {
    if (kSpeechRef.current) clearTimeout(kSpeechRef.current);
    setKochooSpeech(text);
    kSpeechRef.current = setTimeout(() => setKochooSpeech(""), 3200);
  }, []);

  const sayPochoo = useCallback((text: string) => {
    if (pSpeechRef.current) clearTimeout(pSpeechRef.current);
    setPochooSpeech(text);
    pSpeechRef.current = setTimeout(() => setPochooSpeech(""), 3200);
  }, []);

  const triggerDuoSequence = useCallback(
    (seqId?: DuoSequenceId, playSound = true) => {
      if (duoTimerRef.current) clearTimeout(duoTimerRef.current);
      let def = DUO_SEQUENCES.find((s) => s.id === seqId);
      if (!def) {
        let idx = Math.floor(Math.random() * DUO_SEQUENCES.length);
        if (idx === lastSeqIdxRef.current) idx = (idx + 1) % DUO_SEQUENCES.length;
        lastSeqIdxRef.current = idx;
        def = DUO_SEQUENCES[idx];
      }

      setKochooReaction("idle");
      setPochooReaction("waiting");
      setDuoSequence(def.id);
      setDuoStartedAt(Date.now());

      if (def.kochooLine) sayKochoo(def.kochooLine);
      if (def.pochooLine) {
        const line = def.pochooLine;
        setTimeout(() => sayPochoo(line), 550);
      }

      if (playSound) playMuseChime(def.id, prefs.soundEnabled);
      duoTimerRef.current = setTimeout(() => {
        setDuoSequence(null);
      }, def.durationMs);
    },
    [prefs.soundEnabled, sayKochoo, sayPochoo]
  );

  const triggerKochoo = useCallback(
    (nextReaction?: Exclude<MuseReactionId, "idle">, customMsg?: string, playSound = true) => {
      if (kTimerRef.current) clearTimeout(kTimerRef.current);
      setDuoSequence(null);

      let chosen = nextReaction;
      if (!chosen) {
        let idx = Math.floor(Math.random() * KOCHOO_REACTIONS.length);
        if (idx === lastKIdxRef.current) idx = (idx + 1) % KOCHOO_REACTIONS.length;
        lastKIdxRef.current = idx;
        chosen = KOCHOO_REACTIONS[idx].id;
      }

      setKochooReaction(chosen);
      const pool = [...config.roleMessages, ...KOCHOO_MESSAGES];
      const msg =
        customMsg ||
        (chosen === "adjust-topi"
          ? "Look at my topi!"
          : pool[Math.floor(Math.random() * pool.length)] || KOCHOO_MESSAGES[0]);
      sayKochoo(msg);

      if (playSound) playMuseChime(chosen, prefs.soundEnabled);
      kTimerRef.current = setTimeout(() => setKochooReaction("idle"), 2300);
    },
    [config.roleMessages, prefs.soundEnabled, sayKochoo]
  );

  const triggerPochoo = useCallback(
    (nextReaction?: Exclude<PatientReactionId, "waiting">, customMsg?: string, playSound = true) => {
      if (pTimerRef.current) clearTimeout(pTimerRef.current);
      setDuoSequence(null);

      let def = POCHOO_REACTIONS.find((r) => r.id === nextReaction);
      if (!def) {
        let idx = Math.floor(Math.random() * POCHOO_REACTIONS.length);
        if (idx === lastPIdxRef.current) idx = (idx + 1) % POCHOO_REACTIONS.length;
        lastPIdxRef.current = idx;
        def = POCHOO_REACTIONS[idx];
      }

      setPochooReaction(def.id);
      const msg = customMsg || POCHOO_MESSAGES[Math.floor(Math.random() * POCHOO_MESSAGES.length)] || def.message;
      sayPochoo(msg);

      if (playSound) playMuseChime(def.id, prefs.soundEnabled);
      pTimerRef.current = setTimeout(() => setPochooReaction("waiting"), 2400);
    },
    [prefs.soundEnabled, sayPochoo]
  );

  const doubleTapKochoo = useCallback(() => {
    const specialPool: DuoSequenceId[] = [
      "copy-dance",
      "tap-shoulder-surprise",
      "topi-surprise",
      "jump-imitate",
      "funny-face-laugh",
      "playful-celebration",
    ];
    const seq = specialPool[Math.floor(Math.random() * specialPool.length)];
    triggerDuoSequence(seq, true);
  }, [triggerDuoSequence]);

  const doubleTapPochoo = useCallback(() => {
    const specialPool: DuoSequenceId[] = [
      "pochoo-surprises-kochoo",
      "playful-chase",
      "busy-vs-attention",
      "sync-dance",
    ];
    const seq = specialPool[Math.floor(Math.random() * specialPool.length)];
    triggerDuoSequence(seq, true);
  }, [triggerDuoSequence]);

  // Autonomous organic random idle & mini duo animations when staff are working
  useEffect(() => {
    if (!animationsOn) return;
    const capTimer = setInterval(() => setIdleIndex((i) => i + 1), 6500);

    let alive = true;
    let randTimer: ReturnType<typeof setTimeout>;
    function scheduleNextIdlePlay() {
      const delay = 9500 + Math.floor(Math.random() * 8500);
      randTimer = setTimeout(() => {
        if (!alive) return;
        if (!draggingTarget && !duoSequence && kochooReaction === "idle" && pochooReaction === "waiting") {
          const roll = Math.random();
          if (roll < 0.55) {
            // Subtle spontaneous interaction between Kochoo & Pochoo
            const ambientSeqs: DuoSequenceId[] = [
              "kochoo-wave-pochoo",
              "pochoo-ignores",
              "tap-shoulder-surprise",
              "laugh-and-confused",
              "topi-surprise",
              "busy-vs-attention",
              "jump-imitate",
            ];
            const pick = ambientSeqs[Math.floor(Math.random() * ambientSeqs.length)];
            triggerDuoSequence(pick, false);
          } else if (roll < 0.8) {
            triggerKochoo(Math.random() < 0.5 ? "adjust-topi" : "wave", undefined, false);
          } else {
            triggerPochoo("gentle-smile", "I'm still sleepy!", false);
          }
        }
        scheduleNextIdlePlay();
      }, delay);
    }
    scheduleNextIdlePlay();

    return () => {
      alive = false;
      clearInterval(capTimer);
      clearTimeout(randTimer);
    };
  }, [animationsOn, draggingTarget, duoSequence, kochooReaction, pochooReaction, triggerDuoSequence, triggerKochoo, triggerPochoo]);

  // Live ticker events
  useEffect(() => {
    if (!tasks) return;
    const nextMap: Record<string, number> = {};
    for (const t of tasks) nextMap[t.id] = t.count;
    const prev = prevCountsRef.current;
    const hasPrev = Object.keys(prev).length > 0;
    if (hasPrev) {
      if (portal === "lab" && (nextMap["lab-proc"] || 0) > (prev["lab-proc"] || 0)) {
        triggerKochoo("surprised", "New lab test order received!", false);
      } else if (portal === "doctor" && (nextMap["doc-rev"] || 0) > (prev["doc-rev"] || 0)) {
        triggerKochoo("thinking", "Lab results ready for review!", false);
      } else if (portal === "pharmacy" && (nextMap["pharm-q"] || 0) > (prev["pharm-q"] || 0)) {
        triggerKochoo("happy-dance", "Paid Rx ready at Dispensary!", false);
      }
    }
    prevCountsRef.current = nextMap;
  }, [tasks, portal, triggerKochoo]);

  // Pointer Drag + Single-Tap + Double-Tap Disambiguator
  function startPointerInteraction(target: "kochoo" | "pochoo" | "duo", e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture?.(e.pointerId);

    dragSessionRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      initCoords: { ...coords },
      hasMoved: false,
    };

    function onMove(ev: PointerEvent) {
      const ds = dragSessionRef.current;
      if (!ds) return;
      const dx = ev.clientX - ds.startX;
      const dy = ev.clientY - ds.startY;
      if (!ds.hasMoved && Math.hypot(dx, dy) > 6) {
        ds.hasMoved = true;
        setDraggingTarget(ds.target);
      }
      if (ds.hasMoved) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const init = ds.initCoords;
        let next: CharacterScreenCoords;
        if (ds.target === "kochoo") {
          next = {
            ...init,
            kx: clampCoord(init.kx + dx, 75, w - 75),
            ky: clampCoord(init.ky + dy, 95, h - 85),
          };
        } else if (ds.target === "pochoo") {
          next = {
            ...init,
            px: clampCoord(init.px + dx, 75, w - 75),
            py: clampCoord(init.py + dy, 95, h - 85),
          };
        } else {
          // Move BOTH characters together preserving relative spacing clamped inside screen
          next = {
            kx: clampCoord(init.kx + dx, 75, w - 75),
            ky: clampCoord(init.ky + dy, 95, h - 85),
            px: clampCoord(init.px + dx, 75, w - 75),
            py: clampCoord(init.py + dy, 95, h - 85),
          };
        }
        latestCoordsRef.current = next;
        setCoords(next);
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
        persistCoords(latestCoordsRef.current);
        return;
      }

      // It was a tap (not a drag) — distinguish single tap vs double tap!
      const now = performance.now();
      const prevTap = lastTapTimeRef.current[ds.target] || 0;
      if (now - prevTap < 270) {
        const tId = singleTapTimersRef.current[ds.target];
        if (tId) clearTimeout(tId);
        lastTapTimeRef.current[ds.target] = 0;

        if (ds.target === "kochoo") doubleTapKochoo();
        else if (ds.target === "pochoo") doubleTapPochoo();
        else triggerDuoSequence();
        return;
      }

      lastTapTimeRef.current[ds.target] = now;
      singleTapTimersRef.current[ds.target] = setTimeout(() => {
        if (ds.target === "kochoo") triggerKochoo();
        else if (ds.target === "pochoo") triggerPochoo();
        else triggerDuoSequence();
      }, 250);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  const captionText = useMemo(() => {
    if (kochooSpeech) return `Kochoo: ${kochooSpeech}`;
    if (pochooSpeech) return `Pochoo: ${pochooSpeech}`;
    return config.idleActivities[idleIndex % config.idleActivities.length];
  }, [kochooSpeech, pochooSpeech, config.idleActivities, idleIndex]);

  // ---------- LARGER WELCOME SHOWCASE (Staff Login Page) ----------
  if (variant === "welcome") {
    return (
      <div className="bg-gradient-to-br from-amc-light via-white to-emerald-50 border border-emerald-200 rounded-2xl p-5 shadow-sm flex flex-col items-center text-center space-y-3">
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amc-green/15 text-amc-green">
            Interactive 3D Companions
          </span>
          <h2 className="font-display text-xl font-bold text-amc-navy mt-1">
            Kochoo &amp; Pochoo
          </h2>
          <p className="text-xs text-slate-600">
            Tap or double-tap Kochoo, Pochoo, or the middle between them!
          </p>
        </div>

        <div className="w-full h-64 sm:h-72 bg-transparent">
          <ClinicDual3DScene
            portal="welcome"
            kochooReaction={kochooReaction}
            pochooReaction={pochooReaction}
            duoSequence={duoSequence}
            duoStartedAt={duoStartedAt}
            animated={animationsOn}
            viewportMode={false}
            onTapKochoo={() => triggerKochoo()}
            onDoubleTapKochoo={doubleTapKochoo}
            onTapPochoo={() => triggerPochoo()}
            onDoubleTapPochoo={doubleTapPochoo}
            onDoubleTapDuo={() => triggerDuoSequence()}
          />
        </div>

        <div className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-amc-navy shadow-sm">
          {captionText}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => triggerKochoo()}
            className="bg-amc-green text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition"
          >
            Tap Kochoo
          </button>
          <button
            type="button"
            onClick={() => triggerPochoo()}
            className="bg-amc-navy text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition"
          >
            Tap Pochoo
          </button>
          <button
            type="button"
            onClick={() => triggerDuoSequence()}
            className="bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-600 transition"
          >
            Duo Play!
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
            className="border border-slate-300 bg-white text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold"
          >
            Motion: {animationsOn ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
            className="border border-slate-300 bg-white text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold"
          >
            Sound: {prefs.soundEnabled ? "On" : "Muted"}
          </button>
        </div>
      </div>
    );
  }

  // ---------- FREE-DRAGGING FULL-VIEWPORT TRANSPARENT 3D OVERLAY (NO MINIMIZE/HIDE) ----------
  const isExpanded = prefs.mode === "expanded";

  return (
    <>
      <Suspense fallback={null}>
        <WorkflowParamObserver
          portal={portal}
          onEvent={(sig) => {
            if (sig.duoSequence) {
              triggerDuoSequence(sig.duoSequence, true);
            } else {
              triggerKochoo(sig.reaction, sig.message, true);
              if (sig.patientReaction) {
                setTimeout(() => triggerPochoo(sig.patientReaction, undefined, false), 450);
              }
            }
          }}
        />
      </Suspense>

      {/* Transparent Full-Viewport 3D Overlay (pointer-events-none outside character hitboxes) */}
      <div className="fixed inset-0 z-40 pointer-events-none no-print overflow-hidden">
        <ClinicDual3DScene
          portal={portal}
          kochooReaction={kochooReaction}
          pochooReaction={pochooReaction}
          duoSequence={duoSequence}
          duoStartedAt={duoStartedAt}
          animated={animationsOn}
          viewportMode={true}
          coords={coords}
          draggingTarget={draggingTarget}
          onStartDragKochoo={(e) => startPointerInteraction("kochoo", e)}
          onStartDragPochoo={(e) => startPointerInteraction("pochoo", e)}
          onTapKochoo={() => triggerKochoo()}
          onDoubleTapKochoo={doubleTapKochoo}
          onTapPochoo={() => triggerPochoo()}
          onDoubleTapPochoo={doubleTapPochoo}
          onDoubleTapDuo={() => triggerDuoSequence()}
        />

        {/* Kochoo Floating Speech Bubble */}
        {kochooSpeech && (
          <div
            style={{
              transform: `translate3d(${Math.round(Math.max(10, coords.kx - 90))}px, ${Math.round(Math.max(12, coords.ky - 125))}px, 0)`,
            }}
            className="fixed top-0 left-0 bg-white/95 border-2 border-amc-green text-amc-navy shadow-lg rounded-2xl px-3 py-1.5 text-xs font-extrabold max-w-[195px]"
          >
            <span className="text-amc-green mr-1">Kochoo:</span>
            {kochooSpeech}
          </div>
        )}

        {/* Pochoo Floating Speech Bubble */}
        {pochooSpeech && (
          <div
            style={{
              transform: `translate3d(${Math.round(Math.max(10, coords.px - 90))}px, ${Math.round(Math.max(12, coords.py - 125))}px, 0)`,
            }}
            className="fixed top-0 left-0 bg-white/95 border-2 border-amc-navy text-amc-navy shadow-lg rounded-2xl px-3 py-1.5 text-xs font-extrabold max-w-[195px]"
          >
            <span className="text-sky-700 mr-1">Pochoo:</span>
            {pochooSpeech}
          </div>
        )}

        {/* Subtle Drag Indicator Toast */}
        {draggingTarget && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 bg-amc-navy text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-lg">
            Dragging {draggingTarget === "duo" ? "Kochoo & Pochoo Together" : draggingTarget === "kochoo" ? "Kochoo" : "Pochoo"} — release anywhere
          </div>
        )}

        {/* Compact Control Bar + Move-Both Drag Handle — NO minimize or hide button */}
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 pointer-events-auto max-w-[94vw]">
          <div className="bg-white/95 backdrop-blur border border-emerald-200 rounded-2xl shadow-xl px-2.5 py-1.5 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => startPointerInteraction("duo", e)}
                title="Drag here to move BOTH Kochoo and Pochoo together!"
                className={`touch-none select-none px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition ${
                  draggingTarget === "duo"
                    ? "bg-amber-500 text-white border-amber-500 cursor-grabbing"
                    : "bg-amber-50 text-amber-900 border-amber-300 cursor-grab hover:bg-amber-100"
                }`}
              >
                ✥ Move Both
              </button>
              <button
                type="button"
                onClick={() => triggerKochoo()}
                className="bg-amc-green text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:bg-amc-dark transition"
              >
                Kochoo
              </button>
              <button
                type="button"
                onClick={() => triggerPochoo()}
                className="bg-amc-navy text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:bg-amc-dark transition"
              >
                Pochoo
              </button>
              <button
                type="button"
                onClick={() => triggerDuoSequence()}
                className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold hover:bg-amc-dark transition"
              >
                Duo Play
              </button>
              <button
                type="button"
                onClick={() => updatePrefs({ mode: isExpanded ? "compact" : "expanded" })}
                className="bg-emerald-50 border border-emerald-200 text-amc-navy px-2 py-1 rounded-lg text-[10px] font-bold hover:bg-emerald-100"
              >
                {isExpanded ? "Compact" : "Panel"}
              </button>
              <button
                type="button"
                onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
                title="Toggle soft sound effects"
                className="px-2 py-1 rounded-lg text-[11px] font-bold border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {prefs.soundEnabled ? "🔊" : "🔇"}
              </button>
            </div>

            {isExpanded && (
              <div className="w-[300px] sm:w-[355px] space-y-2 pt-1.5 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span className="truncate font-medium">{captionText}</span>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const reset = defaultCoordsForViewport(window.innerWidth, window.innerHeight);
                        setCoords(reset);
                        persistCoords(reset);
                      }}
                      className="font-bold border border-slate-300 rounded px-2 py-0.5 text-slate-600 hover:bg-slate-50"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
                      className="font-bold border border-slate-300 rounded px-2 py-0.5 text-amc-navy bg-slate-50"
                    >
                      Motion: {animationsOn ? "On" : "Off"}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Kochoo &amp; Pochoo Duo Sequences
                  </div>
                  <div className="grid grid-cols-3 gap-1 max-h-24 overflow-y-auto">
                    {DUO_SEQUENCES.map((seq) => (
                      <button
                        key={seq.id}
                        type="button"
                        onClick={() => triggerDuoSequence(seq.id)}
                        className={`text-[10px] px-1.5 py-1 rounded border truncate transition ${
                          duoSequence === seq.id
                            ? "bg-amber-500 text-white border-amber-500 font-bold"
                            : "bg-white hover:bg-amber-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        {seq.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Kochoo (Single / Double-Tap Actions)
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {KOCHOO_REACTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => triggerKochoo(r.id)}
                        className={`text-[10px] px-1.5 py-1 rounded border text-left truncate transition ${
                          kochooReaction === r.id
                            ? "bg-amc-green text-white border-amc-green font-bold"
                            : "bg-white hover:bg-amc-light border-slate-200 text-slate-700"
                        }`}
                      >
                        <span className="mr-1">{r.badge}</span>
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Pochoo (Patient Actions)
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {POCHOO_REACTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => triggerPochoo(r.id)}
                        className={`text-[10px] px-1.5 py-1 rounded border text-center truncate transition ${
                          pochooReaction === r.id
                            ? "bg-amc-navy text-white border-amc-navy font-bold"
                            : "bg-white hover:bg-slate-100 border-slate-200 text-slate-700"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
