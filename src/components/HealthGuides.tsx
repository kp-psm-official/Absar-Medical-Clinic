"use client";

import { useState } from "react";
import Link from "next/link";

interface GuideItem {
  id: string;
  topic: string;
  summary: string;
  points: string[];
  whenToVisit: string;
}

const GUIDES: GuideItem[] = [
  {
    id: "child-fever",
    topic: "Fever in children: what to do at home and when to come in",
    summary: "Basic comfort care, hydration, and warning signs parents should watch for.",
    points: [
      "Give fluids often in small sips: plain water, breast milk, or ORS.",
      "Keep clothing light and the room airy. Avoid heavy blankets or cold-water baths.",
      "Only use fever medicine at the dose advised by a doctor or pharmacist. Never give aspirin to children.",
      "Do not start leftover antibiotics on your own; most short childhood fevers are viral.",
    ],
    whenToVisit:
      "Come to the clinic right away if a baby under 3 months has a fever, if fever lasts beyond 2 to 3 days, or if your child shows fast breathing, unusual drowsiness, or repeated vomiting.",
  },
  {
    id: "diabetes-care",
    topic: "Managing blood sugar at home between visits",
    summary: "Simple habits around meal timing, medicine doses, and foot care.",
    points: [
      "Eat at steady times each day and keep portions of roti or rice balanced with vegetables and protein.",
      "Take your prescribed tablets or insulin on time, even on mornings when your reading looks normal.",
      "Check your feet daily for small cuts or blisters and wear comfortable closed shoes.",
      "Bring your previous prescription and blood sugar readings when you visit for follow-up.",
    ],
    whenToVisit:
      "Plan a routine sugar, HbA1c, and kidney check every 3 to 6 months, or visit earlier if you feel dizzy, unusually thirsty, or notice a foot wound that is slow to heal.",
  },
  {
    id: "blood-test-prep",
    topic: "Preparing for a fasting blood test",
    summary: "What fasting includes, drinking plain water, and morning lab hours.",
    points: [
      "For fasting blood sugar or lipid tests, avoid food, tea, milk, and sweet drinks for 8 to 12 hours before giving your sample.",
      "You can and should drink plain water—it keeps you comfortable and helps blood collection.",
      "Visit the laboratory counter early (from 9:00 AM) so you can finish your test and eat soon after.",
      "Ask the lab technician before taking morning diabetes tablets if you are fasting for a sugar test.",
    ],
    whenToVisit:
      "You can walk directly to the AMC Laboratory counter during OPD hours (Mon–Sat, 9:00 AM – 6:00 PM) with or without a doctor's slip.",
  },
];

export default function HealthGuides() {
  const [openId, setOpenId] = useState<string | null>(GUIDES[0].id);

  return (
    <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
      {GUIDES.map((g) => {
        const isOpen = openId === g.id;
        return (
          <div key={g.id}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : g.id)}
              aria-expanded={isOpen}
              className="w-full text-left px-4 sm:px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50 transition"
            >
              <div>
                <h3 className="font-bold text-base sm:text-lg text-amc-navy">{g.topic}</h3>
                <p className="text-sm text-slate-600 mt-0.5">{g.summary}</p>
              </div>
              <span className="text-sm font-bold text-amc-dark shrink-0 pt-0.5">
                {isOpen ? "Hide −" : "Read +"}
              </span>
            </button>

            {isOpen && (
              <div className="px-4 sm:px-6 pb-5 pt-1 space-y-3 text-sm text-slate-700 bg-slate-50/70 border-t border-slate-100">
                <ul className="list-disc pl-5 space-y-1.5">
                  {g.points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
                <p className="text-slate-800">
                  <span className="font-bold text-amc-navy">When to visit: </span>
                  {g.whenToVisit}
                </p>
                <div className="pt-1">
                  <Link href="/appointments" className="text-sm font-bold text-amc-dark hover:underline">
                    Book a clinic visit &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
