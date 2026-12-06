"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import MuseCharacterSvg from "@/components/MuseCharacterSvg";
import {
  DEFAULT_MUSE_PREFS,
  detectWorkflowEventFromQuery,
  GENERAL_MUSE_MESSAGES,
  MUSE_PORTAL_CONFIG,
  MUSE_REACTIONS,
  MUSE_STORAGE_KEY,
  playMuseChime,
  type MusePortal,
  type MusePreferences,
  type MuseReactionId,
} from "@/lib/muse-config";
import type { TickerTaskItem } from "@/lib/ticker";

function WorkflowParamObserver({
  portal,
  onEvent,
}: {
  portal: MusePortal;
  onEvent: (sig: { key: string; reaction: Exclude<MuseReactionId, "idle">; message: string }) => void;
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
  const [reaction, setReaction] = useState<MuseReactionId>("idle");
  const [message, setMessage] = useState<string>("");
  const [idleIndex, setIdleIndex] = useState(0);
  const [cheers, setCheers] = useState(0);
  const [bubbleVisible, setBubbleVisible] = useState(false);

  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevCountsRef = useRef<Record<string, number>>({});

  const config = MUSE_PORTAL_CONFIG[portal] || MUSE_PORTAL_CONFIG.dashboard;
  const animationsOn = prefs.animationsEnabled && !osReducedMotion;

  // Load persisted staff preferences & OS reduced-motion preference safely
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
          soundEnabled: Boolean(parsed.soundEnabled), // remains false unless explicitly saved true
          animationsEnabled: parsed.animationsEnabled !== undefined ? Boolean(parsed.animationsEnabled) : true,
          mode:
            parsed.mode === "expanded" || parsed.mode === "minimized" || parsed.mode === "compact"
              ? parsed.mode
              : "compact",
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

  // Gentle idle activity cycling when animated
  useEffect(() => {
    if (!animationsOn) return;
    const id = setInterval(() => {
      setIdleIndex((i) => i + 1);
    }, 6000);
    return () => clearInterval(id);
  }, [animationsOn]);

  function triggerReaction(
    nextReaction: Exclude<MuseReactionId, "idle">,
    customMessage?: string,
    playSound = true
  ) {
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    setReaction(nextReaction);
    setBubbleVisible(true);
    setCheers((c) => c + 1);

    if (customMessage) {
      setMessage(customMessage);
    } else {
      const pool = [...config.roleMessages, ...GENERAL_MUSE_MESSAGES];
      const idx = Math.floor(Math.random() * pool.length);
      setMessage(pool[idx] || config.roleMessages[0]);
    }

    if (playSound) playMuseChime(nextReaction, prefs.soundEnabled);

    reactionTimerRef.current = setTimeout(() => {
      setReaction("idle");
    }, 2200);
  }

  function triggerRandomReaction() {
    const pick = MUSE_REACTIONS[Math.floor(Math.random() * MUSE_REACTIONS.length)];
    triggerReaction(pick.id);
  }

  // Live queue-aware subtle reactions triggered by real ticker task transitions
  useEffect(() => {
    if (!tasks) return;
    const nextMap: Record<string, number> = {};
    for (const t of tasks) nextMap[t.id] = t.count;
    const prev = prevCountsRef.current;
    const hasPrev = Object.keys(prev).length > 0;

    if (hasPrev) {
      if (portal === "lab" && (nextMap["lab-proc"] || 0) > (prev["lab-proc"] || 0)) {
        triggerReaction("surprised", "New laboratory test order received!", false);
      } else if (portal === "doctor" && (nextMap["doc-rev"] || 0) > (prev["doc-rev"] || 0)) {
        triggerReaction("thinking", "Laboratory results received for doctor review!", false);
      } else if (portal === "pharmacy" && (nextMap["pharm-q"] || 0) > (prev["pharm-q"] || 0)) {
        triggerReaction("happy-dance", "Paid prescription ready at Dispensary!", false);
      }
    }
    prevCountsRef.current = nextMap;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, portal]);

  const activeCaption = useMemo(() => {
    if (message && bubbleVisible) return message;
    return config.idleActivities[idleIndex % config.idleActivities.length];
  }, [message, bubbleVisible, config.idleActivities, idleIndex]);

  // ---------- LARGER WELCOME SHOWCASE (Staff Login Screen) ----------
  if (variant === "welcome") {
    return (
      <div className="bg-gradient-to-br from-amc-light via-white to-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center space-y-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amc-green/15 text-amc-green">
            AMC Clinical AI Companion
          </span>
          <h2 className="font-display text-xl font-bold text-amc-navy">Meet Muse</h2>
          <p className="text-xs text-slate-600 max-w-xs">
            Your friendly clinic assistant across Reception, Doctor, Laboratory, and Pharmacy portals.
          </p>
        </div>

        <button
          type="button"
          onClick={triggerRandomReaction}
          title="Click Muse for a friendly greeting!"
          className="w-60 sm:w-64 rounded-2xl bg-white/80 border border-emerald-100 p-2 shadow-sm hover:shadow-md transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-amc-green"
        >
          <MuseCharacterSvg
            portal="welcome"
            reaction={reaction}
            animated={animationsOn}
            className="w-full h-auto"
          />
        </button>

        <div className="w-full max-w-xs bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-amc-navy shadow-sm">
          {activeCaption}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={triggerRandomReaction}
            className="bg-amc-navy text-white px-3.5 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition"
          >
            Tap Muse to Wave!
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
            className="border border-slate-300 bg-white text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-50"
          >
            Motion: {prefs.animationsEnabled ? "On" : "Off"}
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

  // ---------- FLOATING BOTTOM-RIGHT MASCOT DOCK (All Staff Portals) ----------
  return (
    <>
      <Suspense fallback={null}>
        <WorkflowParamObserver
          portal={portal}
          onEvent={(sig) => triggerReaction(sig.reaction, sig.message, true)}
        />
      </Suspense>

      <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 no-print max-w-[92vw]">
        {prefs.mode === "minimized" ? (
          <button
            type="button"
            onClick={() => updatePrefs({ mode: "compact" })}
            title="Restore Muse AI companion"
            className="flex items-center gap-2 bg-amc-navy text-white pl-2.5 pr-3.5 py-2 rounded-full shadow-lg border border-emerald-400/40 hover:bg-amc-dark transition text-xs font-bold"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>Muse AI</span>
            <span className="text-[10px] text-emerald-200">({config.roleTitle.split(" ")[0]})</span>
          </button>
        ) : prefs.mode === "expanded" ? (
          <div className="w-[300px] sm:w-[340px] bg-white border border-emerald-200 rounded-2xl shadow-2xl overflow-hidden transition-all">
            {/* Header */}
            <div className="bg-amc-navy text-white px-3.5 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">{config.title}</div>
                <div className="text-[10px] text-emerald-200 truncate">{config.roleTitle}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updatePrefs({ mode: "compact" })}
                  className="text-[10px] font-bold bg-white/10 hover:bg-white/20 px-2 py-1 rounded"
                >
                  Compact
                </button>
                <button
                  type="button"
                  onClick={() => updatePrefs({ mode: "minimized" })}
                  className="text-[10px] font-bold bg-white/10 hover:bg-white/20 px-2 py-1 rounded"
                >
                  Minimize
                </button>
              </div>
            </div>

            {/* Interactive Muse Stage */}
            <div className="p-3 bg-gradient-to-b from-amc-light/60 to-white space-y-2.5">
              <button
                type="button"
                onClick={triggerRandomReaction}
                className="w-full rounded-xl bg-white border border-emerald-100 p-1.5 hover:shadow transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-amc-green"
                title="Tap Muse for a random reaction!"
              >
                <MuseCharacterSvg
                  portal={portal}
                  reaction={reaction}
                  animated={animationsOn}
                  className="w-52 h-auto mx-auto"
                />
              </button>

              <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-amc-navy font-medium flex items-center justify-between gap-2">
                <span>{activeCaption}</span>
                {cheers > 0 && (
                  <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    &times;{cheers}
                  </span>
                )}
              </div>

              {/* Quick Controls Row */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={triggerRandomReaction}
                  className="bg-amc-green text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amc-dark transition"
                >
                  Random Reaction
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                      prefs.soundEnabled
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}
                  >
                    {prefs.soundEnabled ? "Sound On" : "Muted"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePrefs({ animationsEnabled: !prefs.animationsEnabled })}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                      animationsOn
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}
                  >
                    {animationsOn ? "Motion On" : "Motion Off"}
                  </button>
                </div>
              </div>

              {/* 12 Interactive Expressions Grid */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Muse Reactions (Tap Any)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {MUSE_REACTIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => triggerReaction(r.id)}
                      className={`text-[11px] px-1.5 py-1 rounded-md border text-left truncate transition ${
                        reaction === r.id
                          ? "bg-amc-navy text-white border-amc-navy font-bold"
                          : "bg-white hover:bg-amc-light border-slate-200 text-slate-700"
                      }`}
                    >
                      <span className="mr-1">{r.badge}</span>
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* COMPACT FLOATING MODE */
          <div className="flex flex-col items-end gap-1.5">
            {bubbleVisible && (
              <div className="max-w-[235px] bg-white border border-emerald-200 shadow-lg rounded-xl px-3 py-1.5 text-xs font-semibold text-amc-navy flex items-start gap-2">
                <span className="flex-1">{activeCaption}</span>
                <button
                  type="button"
                  onClick={() => setBubbleVisible(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                  aria-label="Close Muse message"
                >
                  &times;
                </button>
              </div>
            )}

            <div className="bg-white/95 backdrop-blur border border-emerald-200 rounded-2xl shadow-lg p-1.5 w-[205px] sm:w-[225px]">
              <div className="flex items-center justify-between px-1.5 pb-1">
                <span className="text-[10px] font-extrabold text-amc-navy truncate">{config.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updatePrefs({ mode: "expanded" })}
                    className="text-[10px] font-bold text-amc-green hover:underline"
                  >
                    Panel
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => updatePrefs({ mode: "minimized" })}
                    className="text-[10px] font-bold text-slate-500 hover:text-amc-navy"
                    title="Minimize Muse"
                  >
                    &mdash;
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={triggerRandomReaction}
                title="Tap Muse to interact!"
                className="w-full rounded-xl bg-amc-light/40 hover:bg-amc-light/70 transition p-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amc-green"
              >
                <MuseCharacterSvg
                  portal={portal}
                  reaction={reaction}
                  animated={animationsOn}
                  className="w-full h-auto"
                />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
