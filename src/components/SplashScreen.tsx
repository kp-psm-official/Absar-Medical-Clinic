"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

// Separate loading / splash animation for the AMC logo, shown once
// when the home page is first opened in a session. A plain white
// full-screen welcome screen: the logo builds up in stages in place
// (logo, then the welcome message, then the tagline, then the town),
// a thin progress bar grows left to right along the bottom edge,
// then the splash fades out and is removed from the page completely
// before the home page shows. The welcome message lives ONLY here —
// the home page hero does not repeat it. On the settled page the
// logos are static — no looping rotation, no second copy, no ghost logo.
const SPLASH_MS = 2600;

export default function SplashScreen() {
  const [gone, setGone] = useState(false);
  const [fading, setFading] = useState(false);
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("amc-splash-shown")) {
      setGone(true);
      return;
    }
    const timers = [
      setTimeout(() => setStage(1), 500),
      setTimeout(() => setStage(2), 1000),
      setTimeout(() => setStage(3), 1500),
      setTimeout(() => setProgress(100), 100),
      setTimeout(() => {
        setFading(true);
        sessionStorage.setItem("amc-splash-shown", "1");
      }, SPLASH_MS),
      setTimeout(() => setGone(true), SPLASH_MS + 500),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  if (gone) return null;

  const fade = (on: boolean) => ({
    opacity: on ? 1 : 0,
    transition: "opacity 0.5s ease-out",
  });

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center"
      style={{ opacity: fading ? 0 : 1, transition: "opacity 0.5s ease-out", pointerEvents: fading ? "none" : "auto" }}
    >
      <div className="flex flex-col items-center px-4 text-center">
        <div style={fade(stage >= 0)}>
          <Image src="/logo.png" alt="" width={260} height={78} priority />
        </div>
        <p
          className="mt-5 font-display text-2xl md:text-3xl font-bold text-amc-navy leading-snug"
          style={fade(stage >= 1)}
        >
          Welcome to ABSAR MEDICAL CLINIC - Rustam Mardan.
        </p>
        <p
          className="mt-2 text-base md:text-lg font-semibold text-amc-dark"
          style={fade(stage >= 1)}
        >
          Committed to providing quality healthcare to all our patients 24/7.
        </p>
        <p
          className="mt-2 text-xs md:text-sm font-extrabold tracking-widest text-amc-green uppercase"
          style={fade(stage >= 2)}
        >
          Your Health, Our Priority
        </p>
        <p
          className="mt-3 text-sm text-slate-500"
          style={fade(stage >= 3)}
        >
          Rustam · Mardan · Khyber Pakhtunkhwa
        </p>
      </div>
      <div className="absolute bottom-0 left-0 h-1 bg-amc-green" style={{ width: `${progress}%`, transition: `width ${SPLASH_MS}ms linear` }} />
    </div>
  );
}
