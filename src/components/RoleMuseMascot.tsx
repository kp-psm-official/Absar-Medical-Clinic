"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DEFAULT_MUSE_PREFS,
  detectWorkflowEventFromQuery,
  GENERAL_MUSE_MESSAGES,
  MUSE_PORTAL_CONFIG,
  MUSE_STORAGE_KEY,
  PATIENT_REACTIONS,
  playMuseChime,
  STAFF_MUSE_REACTIONS,
  type MusePortal,
  type MusePreferences,
  type MuseReactionId,
  type PatientReactionId,
} from "@/lib/muse-config";
import type { TickerTaskItem } from "@/lib/ticker";

const ClinicDual3DScene = dynamic(() => import("@/components/ClinicDual3DScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-amc-navy/60 bg-transparent">
      Loading 3D scene…
    </div>
  ),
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
  const [corner, setCorner] = useState<"right" | "left">("right");
  const [osReducedMotion, setOsReducedMotion] = useState(false);

  const [museReaction, setMuseReaction] = useState<MuseReactionId>("idle");
  const [patientReaction, setPatientReaction] = useState<PatientReactionId>("waiting");
  const [speech, setSpeech] = useState<string>("");
  const [speechSpeaker, setSpeechSpeaker] = useState<"Muse" | "Patient" | "">("");
  const [idleIndex, setIdleIndex] = useState(0);

  const museTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const patTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevCountsRef = useRef<Record<string, number>>({});
  const lastMuseIdxRef = useRef(-1);
  const lastPatIdxRef = useRef(-1);

  const config = MUSE_PORTAL_CONFIG[portal] || MUSE_PORTAL_CONFIG.dashboard;
  const animationsOn = prefs.animationsEnabled && !osReducedMotion;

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
          soundEnabled: Boolean(parsed.soundEnabled), // OFF by default
          animationsEnabled:
            parsed.animationsEnabled !== undefined ? Boolean(parsed.animationsEnabled) : true,
          // Never allow hidden/minimized state
          mode: parsed.mode === "expanded" ? "expanded" : "compact",
        });
      }
    } catch {
      /* ignore localStorage issues */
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

  useEffect(() => {
    if (!animationsOn) return;
    const id = setInterval(() => setIdleIndex((i) => i + 1), 6500);
    return () => clearInterval(id);
  }, [animationsOn]);

  function showBubble(speaker: "Muse" | "Patient", text: string) {
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    setSpeechSpeaker(speaker);
    setSpeech(text);
    speechTimerRef.current = setTimeout(() => {
      setSpeech("");
      setSpeechSpeaker("");
    }, 3400);
  }

  function triggerMuseReaction(
    nextReaction?: Exclude<MuseReactionId, "idle">,
    customMessage?: string,
    playSound = true
  ) {
    if (museTimerRef.current) clearTimeout(museTimerRef.current);
    let chosen = nextReaction;
    if (!chosen) {
      let idx = Math.floor(Math.random() * STAFF_MUSE_REACTIONS.length);
      if (idx === lastMuseIdxRef.current) idx = (idx + 1) % STAFF_MUSE_REACTIONS.length;
      lastMuseIdxRef.current = idx;
      chosen = STAFF_MUSE_REACTIONS[idx].id;
    }

    setMuseReaction(chosen);
    const pool = [...config.roleMessages, ...GENERAL_MUSE_MESSAGES];
    const msg =
      customMessage ||
      (chosen === "adjust-topi"
        ? "Topi neatly set and ready to serve patients with a smile!"
        : pool[Math.floor(Math.random() * pool.length)] || config.roleMessages[0]);
    showBubble("Muse", msg);

    if (playSound) playMuseChime(chosen, prefs.soundEnabled);
    museTimerRef.current = setTimeout(() => setMuseReaction("idle"), 2300);
  }

  function triggerPatientReaction(
    nextReaction?: Exclude<PatientReactionId, "waiting">,
    customMessage?: string,
    playSound = true
  ) {
    if (patTimerRef.current) clearTimeout(patTimerRef.current);
    let chosenDef = PATIENT_REACTIONS.find((r) => r.id === nextReaction);
    if (!chosenDef) {
      let idx = Math.floor(Math.random() * PATIENT_REACTIONS.length);
      if (idx === lastPatIdxRef.current) idx = (idx + 1) % PATIENT_REACTIONS.length;
      lastPatIdxRef.current = idx;
      chosenDef = PATIENT_REACTIONS[idx];
    }

    setPatientReaction(chosenDef.id);
    showBubble("Patient", customMessage || chosenDef.message);
    if (playSound) playMuseChime(chosenDef.id, prefs.soundEnabled);
    patTimerRef.current = setTimeout(() => setPatientReaction("waiting"), 2400);
  }

  // Real ticker transitions trigger workflow-aware reactions cleanly
  useEffect(() => {
    if (!tasks) return;
    const nextMap: Record<string, number> = {};
    for (const t of tasks) nextMap[t.id] = t.count;
    const prev = prevCountsRef.current;
    const hasPrev = Object.keys(prev).length > 0;

    if (hasPrev) {
      if (portal === "lab" && (nextMap["lab-proc"] || 0) > (prev["lab-proc"] || 0)) {
        triggerMuseReaction("surprised", "New laboratory test order received!", false);
      } else if (portal === "doctor" && (nextMap["doc-rev"] || 0) > (prev["doc-rev"] || 0)) {
        triggerMuseReaction("thinking", "Laboratory results ready for review!", false);
      } else if (portal === "pharmacy" && (nextMap["pharm-q"] || 0) > (prev["pharm-q"] || 0)) {
        triggerMuseReaction("happy-dance", "Paid prescription ready to dispense!", false);
      }
    }
    prevCountsRef.current = nextMap;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, portal]);

  const captionText = useMemo(() => {
    if (speech) return `${speechSpeaker}: ${speech}`;
    return config.idleActivities[idleIndex % config.idleActivities.length];
  }, [speech, speechSpeaker, config.idleActivities, idleIndex]);

  // ---------- LARGER WELCOME SHOWCASE ON STAFF LOGIN ----------
  if (variant === "welcome") {
    return (
      <div className="bg-gradient-to-br from-amc-light via-white to-emerald-50 border border-emerald-200 rounded-2xl p-5 shadow-sm flex flex-col items-center text-center space-y-3">
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amc-green/15 text-amc-green">
            Interactive 3D Clinic Scene
          </span>
          <h2 className="font-display text-xl font-bold text-amc-navy mt-1">
            Staff Muse &amp; Waiting Patient
          </h2>
          <p className="text-xs text-slate-600">
            Click either character in the 3D scene below to interact.
          </p>
        </div>

        <div className="w-full h-56 sm:h-64 bg-transparent">
          <ClinicDual3DScene
            portal="welcome"
            museReaction={museReaction}
            patientReaction={patientReaction}
            animated={animationsOn}
            onClickMuse={() => triggerMuseReaction()}
            onClickPatient={() => triggerPatientReaction()}
          />
        </div>

        <div className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-amc-navy shadow-sm">
          {captionText}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => triggerMuseReaction()}
            className="bg-amc-green text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition"
          >
            Tap Staff Muse
          </button>
          <button
            type="button"
            onClick={() => triggerPatientReaction()}
            className="bg-amc-navy text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition"
          >
            Tap Patient
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
            className="border border-slate-300 bg-white text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-50"
          >
            Motion: {animationsOn ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
            className="border border-slate-300 bg-white text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-50"
          >
            Sound: {prefs.soundEnabled ? "On" : "Muted"}
          </button>
        </div>
      </div>
    );
  }

  // ---------- PERSISTENT BOTTOM FLOATING DUAL-3D STAGE (NO MINIMIZE/COLLAPSE) ----------
  const isExpanded = prefs.mode === "expanded";
  const dockPositionClass = corner === "right" ? "right-3 sm:right-4" : "left-3 sm:left-4";

  return (
    <>
      <Suspense fallback={null}>
        <WorkflowParamObserver
          portal={portal}
          onEvent={(sig) => {
            triggerMuseReaction(sig.reaction, sig.message, true);
            if (sig.patientReaction) {
              setTimeout(() => triggerPatientReaction(sig.patientReaction, undefined, false), 450);
            }
          }}
        />
      </Suspense>

      <div className={`fixed bottom-3 sm:bottom-4 ${dockPositionClass} z-40 no-print max-w-[94vw] pointer-events-none`}>
        {/* Floating Speech Bubble (never obscures forms) */}
        {speech && (
          <div className="mb-1.5 bg-white/95 border border-emerald-300 shadow-lg rounded-xl px-3 py-1.5 text-xs font-semibold text-amc-navy max-w-[300px] sm:max-w-[340px] pointer-events-auto">
            <span className="text-amc-green font-extrabold mr-1">{speechSpeaker}:</span>
            <span>{speech}</span>
          </div>
        )}

        <div
          className={`bg-transparent overflow-visible transition-all ${
            isExpanded ? "w-[310px] sm:w-[365px]" : "w-[265px] sm:w-[305px]"
          }`}
        >
          {/* Genuinely Transparent 3D Stage floating Staff Muse + Patient Muse + Furniture directly over page */}
          <div
            className={`w-full bg-transparent overflow-visible pointer-events-auto ${
              isExpanded ? "h-[195px] sm:h-[215px]" : "h-[155px] sm:h-[175px]"
            }`}
          >
            <ClinicDual3DScene
              portal={portal}
              museReaction={museReaction}
              patientReaction={patientReaction}
              animated={animationsOn}
              onClickMuse={() => triggerMuseReaction()}
              onClickPatient={() => triggerPatientReaction()}
            />
          </div>

          {/* Slim Floating Control Strip — NO minimize or hide button */}
          <div className="pointer-events-auto bg-white/95 backdrop-blur border border-emerald-200 rounded-xl shadow-md px-2 py-1.5 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => triggerMuseReaction()}
                className="flex-1 bg-amc-green text-white px-2 py-1 rounded-lg text-[11px] font-bold hover:bg-amc-dark transition"
              >
                Tap Muse
              </button>
              <button
                type="button"
                onClick={() => triggerPatientReaction()}
                className="flex-1 bg-amc-navy text-white px-2 py-1 rounded-lg text-[11px] font-bold hover:bg-amc-dark transition"
              >
                Tap Patient
              </button>
              <button
                type="button"
                onClick={() => updatePrefs({ mode: isExpanded ? "compact" : "expanded" })}
                className="bg-emerald-50 border border-emerald-200 text-amc-navy px-2 py-1 rounded-lg text-[10px] font-bold hover:bg-emerald-100"
              >
                {isExpanded ? "Compact" : "Reactions"}
              </button>
              <button
                type="button"
                onClick={() => setCorner((c) => (c === "right" ? "left" : "right"))}
                title="Switch corner left/right"
                className="border border-slate-200 text-slate-600 px-1.5 py-1 rounded-lg text-[10px] font-bold hover:bg-slate-50"
              >
                {corner === "right" ? "←" : "→"}
              </button>
              <button
                type="button"
                onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
                title="Toggle optional soft sound effects"
                className="px-1.5 py-1 rounded-lg text-[11px] font-bold border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {prefs.soundEnabled ? "🔊" : "🔇"}
              </button>
            </div>

            {isExpanded && (
              <div className="space-y-2 pt-1.5 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span className="truncate font-medium">{captionText}</span>
                  <button
                    type="button"
                    onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
                    className="shrink-0 font-bold border border-slate-300 rounded px-2 py-0.5 text-amc-navy bg-slate-50"
                  >
                    Motion: {animationsOn ? "On" : "Off"}
                  </button>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Staff Muse Reactions
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {STAFF_MUSE_REACTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => triggerMuseReaction(r.id)}
                        className={`text-[10px] px-1.5 py-1 rounded border text-left truncate transition ${
                          museReaction === r.id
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
                    Patient Muse Reactions
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {PATIENT_REACTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => triggerPatientReaction(r.id)}
                        className={`text-[10px] px-1.5 py-1 rounded border text-center truncate transition ${
                          patientReaction === r.id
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
