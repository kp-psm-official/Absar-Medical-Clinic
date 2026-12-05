"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export interface HealthGuide {
  id: string;
  category: string;
  readTime: string;
  title: string;
  summary: string;
  img: string;
  points: string[];
  whenToVisit: string;
}

const GUIDES: HealthGuide[] = [
  {
    id: "child-fever",
    category: "Pediatrics",
    readTime: "2 min read",
    title: "Fever in Children: Safe Home Care & Warning Signs",
    summary:
      "How to keep your child comfortable, avoid unsafe self-medication, and recognize when a doctor checkup cannot wait.",
    img: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
    points: [
      "Keep your child hydrated with water, breast milk, ORS, or clear fluids in small, frequent sips.",
      "Dress your child in light cotton clothing and keep the room comfortably ventilated—avoid heavy blankets or ice-cold baths.",
      "Use fever medicine only at the weight-appropriate dose advised by your doctor or pharmacist. Never give aspirin to children.",
      "Do not start leftover antibiotics without a doctor's examination, as most short childhood fevers are viral.",
    ],
    whenToVisit:
      "Visit AMC promptly if a baby under 3 months has any fever, if fever lasts more than 48–72 hours, or if you notice fast breathing, drowsiness, repeated vomiting, or poor fluid intake.",
  },
  {
    id: "diabetes-care",
    category: "General Medicine",
    readTime: "2 min read",
    title: "Daily Diabetes Habits That Keep Sugar Steady",
    summary:
      "Practical meal timing, regular blood sugar checks, and medication routines recommended by our physicians.",
    img: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80",
    points: [
      "Eat meals at regular times each day and balance roti or rice portions with vegetables, pulses, and lean protein.",
      "Take prescribed tablets or insulin at the exact time advised, even when your morning reading looks normal.",
      "Check your feet daily for small cuts, blisters, or numbness, and wear comfortable closed footwear.",
      "Bring your previous prescription and sugar log whenever you come for a follow-up visit so your doctor can adjust doses safely.",
    ],
    whenToVisit:
      "Schedule an HbA1c and kidney/lipid check every 3 to 6 months, or visit immediately if you experience dizziness, sweating, blurry vision, or non-healing foot wounds.",
  },
  {
    id: "blood-test-prep",
    category: "Laboratory",
    readTime: "1 min read",
    title: "How to Prepare for a Fasting Blood Test",
    summary:
      "What fasting actually means, when to drink plain water, and what to bring to the AMC lab counter.",
    img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80",
    points: [
      "For fasting blood sugar or lipid profile tests, avoid food, tea, milk, and sugary drinks for 8 to 12 hours before sampling.",
      "Do drink plain water—staying hydrated makes blood collection easier and does not affect fasting test results.",
      "Come early in the morning during OPD hours (from 9:00 AM) so you can finish fasting tests comfortably and eat afterward.",
      "Ask the lab technician before taking morning diabetes tablets if you are fasting for blood sugar testing.",
    ],
    whenToVisit:
      "You can walk directly into the AMC Laboratory counter during OPD hours with or without a doctor's slip—simply share your name and phone number.",
  },
];

export default function HealthGuides() {
  const [active, setActive] = useState<HealthGuide | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <>
      <div className="grid md:grid-cols-3 gap-6">
        {GUIDES.map((g) => (
          <article
            key={g.id}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-soft hover:-translate-y-1 transition duration-300 overflow-hidden flex flex-col"
          >
            <div className="relative h-48 overflow-hidden">
              <Image
                src={g.img}
                alt={g.title}
                width={800}
                height={500}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-amc-navy text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                {g.category}
              </span>
            </div>
            <div className="p-5 flex flex-col flex-1">
              <p className="text-xs font-medium text-slate-500">AMC Medical Team &middot; {g.readTime}</p>
              <h3 className="font-display font-bold text-lg text-amc-navy leading-snug mt-1.5">
                {g.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">
                {g.summary}
              </p>
              <div className="pt-4 mt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActive(g)}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-amc-dark hover:text-amc-green transition"
                >
                  <span>Read patient guide</span>
                  <span aria-hidden="true">&rarr;</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
          className="fixed inset-0 z-50 bg-amc-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActive(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52">
              <Image
                src={active.img}
                alt={active.title}
                width={800}
                height={450}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close patient guide"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-amc-navy font-bold shadow hover:bg-slate-100 transition flex items-center justify-center"
              >
                &times;
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amc-green">
                <span>{active.category}</span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-slate-500">{active.readTime}</span>
              </div>
              <h3 id="guide-modal-title" className="font-display text-2xl font-bold text-amc-navy leading-snug">
                {active.title}
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {active.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amc-light text-amc-dark text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="rounded-xl bg-amc-light/70 border border-emerald-200/70 p-4 text-sm text-amc-navy">
                <p className="font-bold text-amc-dark">When to visit the clinic</p>
                <p className="mt-1 text-slate-700 leading-relaxed">{active.whenToVisit}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href="/appointments"
                  onClick={() => setActive(null)}
                  className="bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition"
                >
                  Book a Consultation
                </Link>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="text-sm font-semibold text-slate-600 hover:text-amc-navy px-3 py-2"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
