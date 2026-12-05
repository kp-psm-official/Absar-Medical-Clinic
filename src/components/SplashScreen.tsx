"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

// Brisk welcome splash shown once per browser session on first homepage visit.
// Respects prefers-reduced-motion and provides an immediate Skip button so
// urgent visitors are never delayed.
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
      setTimeout(() => setStage(2), 550),
      setTimeout(() => setProgress(100), 60),
      setTimeout(() => {
        setFading(true);
        sessionStorage.setItem("amc-splash-shown", "1");
      }, SPLASH_MS),
      setTimeout(() => setGone(true), SPLASH_MS + 400),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  if (gone) return null;

  const fade = (on: boolean) => ({
    opacity: on ? 1 : 0,
    transform: on ? "translateY(0)" : "translateY(6px)",
    transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
  });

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
        className="absolute top-5 right-5 text-xs font-semibold text-slate-400 hover:text-amc-navy px-3 py-1.5 rounded-full border border-slate-200 transition"
      >
        Skip &rarr;
      </button>

      <div className="flex flex-col items-center text-center max-w-lg">
        <div style={fade(stage >= 0)}>
          <Image src="/logo.png" alt="" width={240} height={72} priority />
        </div>
        <p
          className="mt-6 font-display text-2xl md:text-3xl font-bold text-amc-navy leading-snug"
          style={fade(stage >= 1)}
        >
          Welcome to Absar Medical Clinic
        </p>
        <p
          className="mt-2 text-sm md:text-base font-medium text-slate-600"
          style={fade(stage >= 1)}
        >
          Consultation, Laboratory &amp; Pharmacy under one roof in Rustam, Mardan.
        </p>
        <p
          className="mt-3 text-xs font-extrabold tracking-widest text-amc-green uppercase"
          style={fade(stage >= 2)}
        >
          Your Health, Our Priority
        </p>
      </div>

      <div
        className="absolute bottom-0 left-0 h-1 bg-amc-green"
        style={{ width: `${progress}%`, transition: `width ${SPLASH_MS}ms linear` }}
      />
    </div>
  );
}
