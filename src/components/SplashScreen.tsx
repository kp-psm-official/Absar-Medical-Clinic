"use client";

import { useEffect, useState } from "react";
import AmcLogo from "@/components/AmcLogo";

// Welcome splash shown once per browser session on first homepage visit.
// Uses the enlarged, multi-part animated AMC logo without any slogan.
const SPLASH_MS = 1400;

export default function SplashScreen() {
  const [gone, setGone] = useState(false);
  const [fading, setFading] = useState(false);
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);

  function dismiss() {
    setFading(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("amc-splash-shown", "1");
    }
    setTimeout(() => setGone(true), 350);
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || sessionStorage.getItem("amc-splash-shown")) {
        sessionStorage.setItem("amc-splash-shown", "1");
        setGone(true);
        return;
      }
    }
    const timers = [
      setTimeout(() => setStage(1), 220),
      setTimeout(() => setProgress(100), 60),
      setTimeout(() => {
        setFading(true);
        sessionStorage.setItem("amc-splash-shown", "1");
      }, SPLASH_MS),
      setTimeout(() => setGone(true), SPLASH_MS + 380),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  if (gone) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6"
      style={{
        opacity: fading ? 0 : 1,
        transition: "opacity 0.35s ease-out",
        pointerEvents: fading ? "none" : "auto",
      }}
    >
      <button
        type="button"
        onClick={dismiss}
        className="absolute top-4 right-4 text-xs font-semibold text-slate-500 hover:text-amc-navy px-3.5 py-2 rounded-lg border border-slate-200 transition"
      >
        Skip &rarr;
      </button>

      <div className="flex flex-col items-center text-center max-w-xl">
        <AmcLogo className="w-[270px] sm:w-[370px] md:w-[440px] h-auto" />
        <p
          className="mt-5 font-display text-xl sm:text-2xl font-bold text-amc-navy"
          style={{
            opacity: stage >= 1 ? 1 : 0,
            transform: stage >= 1 ? "translateY(0)" : "translateY(6px)",
            transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
          }}
        >
          Rustam, Mardan &middot; Khyber Pakhtunkhwa
        </p>
      </div>

      <div
        className="absolute bottom-0 left-0 h-1 bg-amc-green"
        style={{ width: `${progress}%`, transition: `width ${SPLASH_MS}ms linear` }}
      />
    </div>
  );
}
