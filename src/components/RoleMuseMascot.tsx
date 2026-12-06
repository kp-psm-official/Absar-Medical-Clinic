"use client";

import { useState } from "react";

export type MusePortal =
  | "reception"
  | "doctor"
  | "lab"
  | "pharmacy"
  | "billing"
  | "reports"
  | "admin"
  | "dashboard";

const ROLE_META: Record<
  MusePortal,
  {
    title: string;
    subtitle: string;
    quips: string[];
  }
> = {
  reception: {
    title: "Muse Reception Desk",
    subtitle: "Checking appointments, preventing duplicate files & welcoming patients on laptop!",
    quips: [
      "Squeak! Laptop warm, queue clean, zero duplicate patients!",
      "Front desk smiles make patients feel healed halfway already!",
      "Click-clack! Checking follow-ups & doctor schedules super fast!",
      "Chai break approved after this check-in wave — squeak!",
    ],
  },
  doctor: {
    title: "Dr. Muse On Duty",
    subtitle: "White coat, stethoscope ready — listening to heartbeats & writing accurate Rx!",
    quips: [
      "Lub-dub, lub-dub! Heartbeat sounds strong & steady today!",
      "Writing clear dosages for Pharmacy — patient safety first, squeak!",
      "Remember to check allergies before finalizing prescriptions!",
      "Squeak! You're doing amazing saving lives in Rustam today!",
    ],
  },
  lab: {
    title: "Scientist Muse Lab",
    subtitle: "Collecting blood samples, spinning lab analyzers & inspecting slides on microscope!",
    quips: [
      "Pipette steady! Checking WBCs under the lens — crystal clear!",
      "Sample labeled, centrifuge spinning, normal ranges calibrated!",
      "Bold flags catch every out-of-range test automatically — squeak!",
      "100% precision mode! Ready for supervisor verification!",
    ],
  },
  pharmacy: {
    title: "Pharmacist Muse Dispensary",
    subtitle: "Searching medicine almera shelves & dispensing exact tablets & syrups safely!",
    quips: [
      "Checking the almera shelf — batch & expiry triple verified!",
      "One strip of tablets & one cough syrup, packed with care!",
      "Squeak! Remember: paid bill at Reception first, then dispense!",
      "Low-stock radar on! Zero expired medicines pass this counter!",
    ],
  },
  billing: {
    title: "Cashier Muse Counter",
    subtitle: "Verifying consolidated bills, welfare discounts & transparent receipts!",
    quips: [
      "Every rupee tallied & QR receipt crystal clear — squeak!",
      "Checking doctor concession notes for deserving patients!",
      "Partial, full, or direct receipt — Reception keeps books spotless!",
    ],
  },
  reports: {
    title: "Auditor Muse Ledger",
    subtitle: "Reviewing daily collections, audit trails & security logs!",
    quips: [
      "Numbers balanced down to the last rupee — squeak!",
      "Every sensitive edit leaves a clean timestamped audit trail!",
    ],
  },
  admin: {
    title: "Director Muse HQ",
    subtitle: "Managing staff accounts, roles, clinic fees & system integrity!",
    quips: [
      "Every role locked tight, every department synced — squeak!",
      "AMC running like Swiss clockwork today!",
    ],
  },
  dashboard: {
    title: "Clinic Mascot Muse",
    subtitle: "Watching over Today's Clinic State across every AMC department!",
    quips: [
      "Squeak! Welcome to Absar Medical Clinic — tap me anytime for luck!",
      "Reception, Doctor, Lab, Pharmacy — one seamless team today!",
      "Tap-tap! Sending good energy to every patient & staff member!",
    ],
  },
};

function MouseCharacter({
  portal,
  happy,
}: {
  portal: MusePortal;
  happy: boolean;
}) {
  return (
    <svg
      viewBox="0 0 220 118"
      className={`w-48 sm:w-56 h-24 sm:h-28 shrink-0 select-none ${happy ? "amc-muse-hop" : ""}`}
      aria-label={`Animated cartoon mouse for ${portal}`}
    >
      <defs>
        <linearGradient id="museFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="museCoat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f1f5f9" />
        </linearGradient>
      </defs>

      {/* Background Role Prop Scenery */}
      {portal === "reception" && (
        <g>
          {/* Desk + glowing AMC Laptop */}
          <rect x="12" y="84" width="196" height="24" rx="5" fill="#15324b" />
          <rect x="18" y="88" width="184" height="5" rx="2" fill="#087f5b" opacity="0.7" />
          {/* Laptop */}
          <polygon points="118,52 178,46 184,80 122,84" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <polygon points="122,55 174,50 179,76 125,79" fill="#d1fae5" />
          <rect x="128" y="59" width="28" height="3" rx="1.5" fill="#087f5b" />
          <rect x="128" y="65" width="38" height="3" rx="1.5" fill="#15324b" opacity="0.6" />
          <rect x="115" y="82" width="76" height="5" rx="2" fill="#64748b" />
        </g>
      )}

      {portal === "doctor" && (
        <g>
          {/* Heartbeat ECG Monitor + Rx Pad */}
          <rect x="132" y="20" width="74" height="44" rx="6" fill="#0f172a" stroke="#087f5b" strokeWidth="2" />
          <path
            d="M138 42 L150 42 L155 29 L161 53 L167 36 L172 42 L198 42"
            fill="none"
            stroke="#34d399"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="amc-muse-ecg"
          />
          <text x="140" y="30" fontSize="8" fill="#6ee7b7" fontWeight="bold">HR 72</text>
          {/* Rx Notepad */}
          <rect x="124" y="70" width="44" height="36" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="130" y="82" fontSize="9" fill="#087f5b" fontWeight="bold">Rx</text>
          <line x1="130" y1="89" x2="160" y2="89" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="130" y1="95" x2="154" y2="95" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="130" y1="101" x2="158" y2="101" stroke="#cbd5e1" strokeWidth="2" />
        </g>
      )}

      {portal === "lab" && (
        <g>
          {/* Lab Bench, Blood Vial Rack, Lab Analyzer & Microscope */}
          <rect x="10" y="96" width="200" height="12" rx="3" fill="#334155" />
          {/* Blood Sample Tubes */}
          <rect x="18" y="64" width="28" height="32" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <rect x="23" y="54" width="6" height="34" rx="3" fill="#ffffff" stroke="#475569" strokeWidth="1" />
          <rect x="23" y="68" width="6" height="19" rx="2" fill="#dc2626" />
          <rect x="22" y="52" width="8" height="4" rx="1" fill="#ef4444" />
          <rect x="34" y="56" width="6" height="32" rx="3" fill="#ffffff" stroke="#475569" strokeWidth="1" />
          <rect x="34" y="70" width="6" height="17" rx="2" fill="#b91c1c" />
          <rect x="33" y="54" width="8" height="4" rx="1" fill="#7c3aed" />
          {/* Lab Analyzer Machine */}
          <rect x="122" y="48" width="44" height="48" rx="5" fill="#f8fafc" stroke="#15324b" strokeWidth="2" />
          <rect x="128" y="54" width="32" height="14" rx="2" fill="#0ea5e9" opacity="0.25" />
          <circle cx="136" cy="78" r="3" fill="#10b981" />
          <circle cx="146" cy="78" r="3" fill="#f59e0b" />
          {/* Microscope */}
          <rect x="174" y="88" width="30" height="8" rx="2" fill="#15324b" />
          <path d="M196 88 C202 72 198 52 184 44" fill="none" stroke="#15324b" strokeWidth="5" strokeLinecap="round" />
          <line x1="184" y1="36" x2="178" y2="62" stroke="#087f5b" strokeWidth="5" strokeLinecap="round" />
          <rect x="171" y="70" width="18" height="3" rx="1" fill="#475569" />
        </g>
      )}

      {portal === "pharmacy" && (
        <g>
          {/* Medicine Almera / Cabinet with bottles and boxes */}
          <rect x="120" y="14" width="86" height="92" rx="5" fill="#f8fafc" stroke="#15324b" strokeWidth="2" />
          <line x1="120" y1="45" x2="206" y2="45" stroke="#15324b" strokeWidth="2" />
          <line x1="120" y1="75" x2="206" y2="75" stroke="#15324b" strokeWidth="2" />
          {/* Shelf 1 Boxes */}
          <rect x="128" y="25" width="18" height="18" rx="2" fill="#087f5b" />
          <rect x="150" y="28" width="22" height="15" rx="2" fill="#0284c7" />
          <rect x="176" y="23" width="22" height="20" rx="2" fill="#f59e0b" />
          {/* Shelf 2 Syrup Bottles */}
          <rect x="130" y="53" width="12" height="20" rx="3" fill="#e11d48" />
          <rect x="132" y="48" width="8" height="5" fill="#334155" />
          <rect x="148" y="55" width="12" height="18" rx="3" fill="#087f5b" />
          <rect x="150" y="50" width="8" height="5" fill="#334155" />
          <rect x="166" y="52" width="16" height="21" rx="3" fill="#6366f1" />
          <rect x="186" y="58" width="14" height="15" rx="2" fill="#10b981" />
          {/* Shelf 3 Pill Strip */}
          <rect x="130" y="82" width="30" height="16" rx="3" fill="#e2e8f0" stroke="#64748b" />
          <circle cx="137" cy="87" r="2.5" fill="#087f5b" />
          <circle cx="145" cy="87" r="2.5" fill="#087f5b" />
          <circle cx="153" cy="87" r="2.5" fill="#087f5b" />
          <circle cx="137" cy="93" r="2.5" fill="#087f5b" />
          <circle cx="145" cy="93" r="2.5" fill="#087f5b" />
          <circle cx="153" cy="93" r="2.5" fill="#087f5b" />
        </g>
      )}

      {(portal === "billing" || portal === "reports" || portal === "admin" || portal === "dashboard") && (
        <g>
          {/* Clinic Receipt / Clipboard + Medical Cross Card */}
          <rect x="132" y="24" width="64" height="76" rx="6" fill="#ffffff" stroke="#15324b" strokeWidth="2" />
          <rect x="150" y="18" width="28" height="10" rx="3" fill="#087f5b" />
          <line x1="142" y1="42" x2="186" y2="42" stroke="#087f5b" strokeWidth="3" strokeLinecap="round" />
          <line x1="142" y1="54" x2="180" y2="54" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <line x1="142" y1="66" x2="174" y2="66" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <circle cx="176" cy="84" r="10" fill="#10b981" opacity="0.2" />
          <path d="M171 84 L175 88 L182 80" fill="none" stroke="#087f5b" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Animated Mouse Tail */}
      <path
        d="M52 86 C26 94 20 68 32 58"
        fill="none"
        stroke="#f472b6"
        strokeWidth="4"
        strokeLinecap="round"
        className="amc-muse-tail"
      />

      {/* Mouse Character */}
      <g className="amc-muse-body">
        {/* Ears */}
        <circle cx="56" cy="30" r="16" fill="url(#museFur)" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="56" cy="30" r="9.5" fill="#fbcfe8" />
        <circle cx="96" cy="30" r="16" fill="url(#museFur)" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="96" cy="30" r="9.5" fill="#fbcfe8" />

        {/* Body + White Medical Coat/Coverall for Doctor/Lab/Pharmacy */}
        <ellipse cx="76" cy="76" rx="26" ry="24" fill={portal === "reception" || portal === "billing" ? "#087f5b" : "url(#museCoat)"} stroke="#94a3b8" strokeWidth="1.5" />
        {(portal === "doctor" || portal === "lab" || portal === "pharmacy") && (
          <path d="M76 54 L76 99" stroke="#cbd5e1" strokeWidth="1.5" />
        )}

        {/* Doctor Stethoscope */}
        {portal === "doctor" && (
          <g>
            <path d="M62 56 C62 74 90 74 90 56" fill="none" stroke="#15324b" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="76" cy="74" r="4" fill="#087f5b" stroke="#ffffff" strokeWidth="1" />
          </g>
        )}

        {/* Reception Headset */}
        {portal === "reception" && (
          <g>
            <path d="M52 44 C52 24 100 24 100 44" fill="none" stroke="#15324b" strokeWidth="2.5" />
            <rect x="48" y="40" width="6" height="10" rx="2" fill="#087f5b" />
            <line x1="51" y1="48" x2="66" y2="54" stroke="#15324b" strokeWidth="1.8" />
          </g>
        )}

        {/* Mouse Head */}
        <ellipse cx="76" cy="44" rx="23" ry="19" fill="url(#museFur)" stroke="#94a3b8" strokeWidth="1.5" />

        {/* Lab Safety Goggles */}
        {portal === "lab" && (
          <g>
            <rect x="57" y="34" width="16" height="11" rx="4" fill="#e0f2fe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.8" />
            <rect x="79" y="34" width="16" height="11" rx="4" fill="#e0f2fe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.8" />
            <line x1="73" y1="39" x2="79" y2="39" stroke="#0284c7" strokeWidth="2" />
          </g>
        )}

        {/* Eyes */}
        {happy ? (
          <>
            <path d="M62 41 Q67 36 72 41" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M81 41 Q86 36 91 41" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="67" cy="40" r="3.4" fill="#0f172a" className="amc-muse-eye" />
            <circle cx="86" cy="40" r="3.4" fill="#0f172a" className="amc-muse-eye" />
            <circle cx="68.2" cy="38.8" r="1.1" fill="#ffffff" />
            <circle cx="87.2" cy="38.8" r="1.1" fill="#ffffff" />
          </>
        )}

        {/* Rosy Cheeks, Nose & Whiskers */}
        <circle cx="59" cy="46" r="3.5" fill="#f9a8d4" opacity="0.65" />
        <circle cx="94" cy="46" r="3.5" fill="#f9a8d4" opacity="0.65" />
        <ellipse cx="76.5" cy="48" rx="4.2" ry="3.1" fill="#ec4899" />
        <path d="M72 52 Q76.5 56 81 52" fill="none" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="48" y1="44" x2="62" y2="47" stroke="#64748b" strokeWidth="1.2" />
        <line x1="48" y1="50" x2="62" y2="50" stroke="#64748b" strokeWidth="1.2" />
        <line x1="104" y1="44" x2="91" y2="47" stroke="#64748b" strokeWidth="1.2" />
        <line x1="104" y1="50" x2="91" y2="50" stroke="#64748b" strokeWidth="1.2" />

        {/* Animated Working Arm & Held Tool */}
        <g className="amc-muse-arm">
          <ellipse cx="102" cy="70" rx="10" ry="6" fill="url(#museFur)" stroke="#94a3b8" strokeWidth="1.2" />
          {portal === "lab" && (
            <>
              <rect x="108" y="50" width="5" height="22" rx="2.5" fill="#ffffff" stroke="#475569" strokeWidth="1" />
              <rect x="108" y="60" width="5" height="11" rx="2" fill="#dc2626" />
            </>
          )}
          {portal === "pharmacy" && (
            <>
              <rect x="108" y="54" width="10" height="16" rx="2" fill="#e11d48" />
              <rect x="110" y="50" width="6" height="4" fill="#15324b" />
            </>
          )}
          {portal === "doctor" && (
            <line x1="106" y1="68" x2="122" y2="76" stroke="#087f5b" strokeWidth="3" strokeLinecap="round" />
          )}
        </g>

        {/* Paws */}
        <ellipse cx="64" cy="98" rx="8" ry="4.5" fill="#fbcfe8" stroke="#94a3b8" strokeWidth="1" />
        <ellipse cx="88" cy="98" rx="8" ry="4.5" fill="#fbcfe8" stroke="#94a3b8" strokeWidth="1" />
      </g>

      {/* Cute Click Sparkles & Hearts */}
      {happy && (
        <g className="amc-muse-spark" fontSize="14" fontWeight="bold">
          <text x="16" y="28" fill="#ec4899">♥</text>
          <text x="108" y="18" fill="#f59e0b">★</text>
          <text x="36" y="18" fill="#10b981">♪</text>
          <text x="122" y="34" fill="#ec4899">♥</text>
        </g>
      )}
    </svg>
  );
}

export default function RoleMuseMascot({
  portal,
}: {
  portal: MusePortal;
}) {
  const [clicks, setClicks] = useState(0);
  const [happy, setHappy] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const meta = ROLE_META[portal] || ROLE_META.dashboard;
  const quip = clicks === 0 ? meta.subtitle : meta.quips[(clicks - 1) % meta.quips.length];

  function onPet() {
    setClicks((c) => c + 1);
    setHappy(false);
    setTimeout(() => setHappy(true), 10);
    setTimeout(() => setHappy(false), 950);
  }

  if (collapsed) {
    return (
      <div className="flex justify-end no-print mb-2">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="text-xs font-bold text-amc-navy bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full hover:bg-emerald-100 transition"
        >
          Show {meta.title} Companion
        </button>
      </div>
    );
  }

  return (
    <div className="no-print bg-gradient-to-r from-emerald-50/80 via-white to-sky-50/80 border border-emerald-200/80 rounded-xl px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shadow-sm mb-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onPet}
          title="Click Muse for a fun reaction!"
          className="cursor-pointer rounded-xl hover:bg-white/70 p-1 transition focus:outline-none focus:ring-2 focus:ring-amc-green"
        >
          <MouseCharacter portal={portal} happy={happy} />
        </button>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-sm text-amc-navy">{meta.title}</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amc-green/15 text-amc-green">
              Tap Muse to interact!
            </span>
            {clicks > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">
                Cheers &times;{clicks}
              </span>
            )}
          </div>
          <div
            className={`text-xs sm:text-sm rounded-lg px-2.5 py-1.5 border transition ${
              happy
                ? "bg-amber-50 border-amber-300 text-amber-950 font-semibold"
                : "bg-white border-slate-200 text-slate-700"
            }`}
          >
            {quip}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setCollapsed(true)}
        className="text-[11px] font-semibold text-slate-500 hover:text-amc-navy self-start shrink-0 px-2 py-1"
      >
        Hide
      </button>
    </div>
  );
}
