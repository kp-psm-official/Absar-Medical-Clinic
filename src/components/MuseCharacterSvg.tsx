"use client";

import type { MusePortal, MuseReactionId } from "@/lib/muse-config";

/**
 * Consistent 3D-shaded Muse AI character illustration with role-specific outfits,
 * animated clinic scenes, 12 expressive facial/pose reactions, and static fallback
 * when animations are turned off or prefers-reduced-motion is set.
 */
export default function MuseCharacterSvg({
  portal,
  reaction = "idle",
  animated = true,
  className = "w-full h-auto",
}: {
  portal: MusePortal;
  reaction?: MuseReactionId;
  animated?: boolean;
  className?: string;
}) {
  const isDancing = reaction === "happy-dance" || reaction === "celebrate";
  const isSquintHappy = reaction === "laugh" || reaction === "blink-smile" || reaction === "happy-dance" || reaction === "heart";
  const isWideEyes = reaction === "surprised" || reaction === "encourage";
  const isSleepy = reaction === "sleepy";
  const isThinking = reaction === "thinking" || reaction === "confused";
  const headTilt = reaction === "confused" ? "rotate(-9 92 78)" : reaction === "thinking" ? "rotate(6 92 78)" : undefined;

  return (
    <svg
      viewBox="0 0 260 184"
      className={`${className} select-none ${animated ? "amc-muse-stage-active" : "amc-muse-stage"}`}
      role="img"
      aria-label={`Muse AI mascot in ${portal} portal`}
    >
      <defs>
        <radialGradient id="museHead3D" cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#e8f5ef" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </radialGradient>
        <radialGradient id="museVisor3D" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#1e4669" />
          <stop offset="65%" stopColor="#15324b" />
          <stop offset="100%" stopColor="#0c2033" />
        </radialGradient>
        <linearGradient id="museCoat3D" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#dbe4ee" />
        </linearGradient>
        <linearGradient id="museGreen3D" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#12b886" />
          <stop offset="100%" stopColor="#087f5b" />
        </linearGradient>
        <linearGradient id="museNavy3D" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c4161" />
          <stop offset="100%" stopColor="#15324b" />
        </linearGradient>
        <filter id="museSoftShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#15324b" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Mint Ambient Aura Backdrop */}
      <ellipse cx="130" cy="96" rx="116" ry="74" fill="#E8F5EF" opacity="0.72" />
      <ellipse cx="130" cy="166" rx="92" ry="10" fill="#15324B" opacity="0.1" />

      {/* ---------------- ROLE-SPECIFIC ENVIRONMENT & PROPS ---------------- */}
      {portal === "reception" && (
        <g>
          {/* Office chair back behind Muse */}
          <rect x="64" y="72" width="56" height="58" rx="14" fill="url(#museNavy3D)" opacity="0.88" />
          {/* Reception Counter & Glowing AMC Laptop */}
          <rect x="22" y="130" width="216" height="36" rx="8" fill="url(#museNavy3D)" filter="url(#museSoftShadow)" />
          <rect x="26" y="130" width="208" height="7" rx="3.5" fill="url(#museGreen3D)" />
          {/* Clipboard on left of counter */}
          <rect x="34" y="106" width="32" height="24" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="44" y="103" width="12" height="5" rx="2" fill="#087F5B" />
          <line x1="40" y1="115" x2="60" y2="115" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="121" x2="56" y2="121" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
          {/* Laptop angled cleanly on counter */}
          <polygon points="148,84 218,76 226,124 154,129" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          <polygon points="153,88 213,81 220,120 158,124" fill="#E8F5EF" />
          <rect x="163" y="96" width="34" height="4" rx="2" fill="#087F5B" />
          <rect x="163" y="105" width="44" height="3.5" rx="1.75" fill="#15324B" opacity="0.55" />
          <rect x="163" y="112" width="28" height="3.5" rx="1.75" fill="#12b886" opacity="0.7" />
          <rect x="142" y="126" width="90" height="6" rx="3" fill="#64748b" />
        </g>
      )}

      {portal === "doctor" && (
        <g>
          {/* Heartbeat ECG Diagnostic Monitor */}
          <rect x="150" y="24" width="90" height="58" rx="9" fill="url(#museNavy3D)" stroke="#087F5B" strokeWidth="2" filter="url(#museSoftShadow)" />
          <rect x="157" y="31" width="76" height="44" rx="5" fill="#0b1b2b" />
          <path
            d="M161 54 L176 54 L182 39 L188 68 L195 47 L200 54 L229 54"
            fill="none"
            stroke="#34d399"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="amc-muse-ecg"
          />
          <text x="163" y="42" fontSize="8.5" fill="#6ee7b7" fontWeight="bold">ECG LIVE</text>
          {/* Medical Chart & Prescription Pad */}
          <rect x="156" y="96" width="74" height="62" rx="7" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" filter="url(#museSoftShadow)" />
          <rect x="176" y="90" width="34" height="10" rx="3" fill="url(#museGreen3D)" />
          <text x="166" y="116" fontSize="12" fill="#087F5B" fontWeight="800">Rx</text>
          <line x1="166" y1="126" x2="218" y2="126" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <line x1="166" y1="136" x2="210" y2="136" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <line x1="166" y1="146" x2="214" y2="146" stroke="#12b886" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {portal === "lab" && (
        <g>
          {/* Lab Workbench */}
          <rect x="18" y="142" width="224" height="20" rx="5" fill="url(#museNavy3D)" />
          {/* Fictional Test Tube Rack (abstract colored samples, no patient labels) */}
          <rect x="24" y="112" width="38" height="30" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          <rect x="30" y="96" width="7" height="40" rx="3.5" fill="#ffffff" stroke="#475569" strokeWidth="1" />
          <rect x="30" y="114" width="7" height="21" rx="2.5" fill="#ef4444" />
          <rect x="41" y="98" width="7" height="38" rx="3.5" fill="#ffffff" stroke="#475569" strokeWidth="1" />
          <rect x="41" y="116" width="7" height="19" rx="2.5" fill="#0ea5e9" />
          <rect x="52" y="100" width="7" height="36" rx="3.5" fill="#ffffff" stroke="#475569" strokeWidth="1" />
          <rect x="52" y="120" width="7" height="15" rx="2.5" fill="#10b981" />
          {/* Lab Analyzer Computer */}
          <rect x="144" y="84" width="52" height="58" rx="7" fill="#ffffff" stroke="#15324B" strokeWidth="2" filter="url(#museSoftShadow)" />
          <rect x="150" y="92" width="40" height="22" rx="3" fill="#0c2033" />
          <path d="M154 106 Q162 96 170 104 T186 99" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
          <circle cx="158" cy="126" r="3.5" fill="#10b981" />
          <circle cx="170" cy="126" r="3.5" fill="#f59e0b" />
          <circle cx="182" cy="126" r="3.5" fill="#0ea5e9" />
          {/* Microscope */}
          <rect x="202" y="132" width="34" height="10" rx="3" fill="#15324B" />
          <path d="M228 132 C236 110 232 82 214 70" fill="none" stroke="#15324B" strokeWidth="6" strokeLinecap="round" />
          <line x1="214" y1="58" x2="206" y2="96" stroke="#087F5B" strokeWidth="6" strokeLinecap="round" />
          <rect x="197" y="108" width="22" height="4" rx="2" fill="#475569" />
        </g>
      )}

      {portal === "pharmacy" && (
        <g>
          {/* Pharmacy Medicine Almera Shelves */}
          <rect x="148" y="18" width="96" height="122" rx="7" fill="#ffffff" stroke="#15324B" strokeWidth="2" filter="url(#museSoftShadow)" />
          <line x1="148" y1="58" x2="244" y2="58" stroke="#15324B" strokeWidth="2" />
          <line x1="148" y1="98" x2="244" y2="98" stroke="#15324B" strokeWidth="2" />
          {/* Shelf 1: Organized Medicine Boxes */}
          <rect x="156" y="30" width="22" height="26" rx="3" fill="#087F5B" />
          <rect x="182" y="34" width="26" height="22" rx="3" fill="#0284c7" />
          <rect x="212" y="28" width="24" height="28" rx="3" fill="#f59e0b" />
          {/* Shelf 2: Syrup Bottles */}
          <rect x="158" y="68" width="14" height="28" rx="4" fill="#e11d48" />
          <rect x="160" y="62" width="10" height="6" rx="1.5" fill="#15324B" />
          <rect x="178" y="70" width="14" height="26" rx="4" fill="#087F5B" />
          <rect x="180" y="64" width="10" height="6" rx="1.5" fill="#15324B" />
          <rect x="198" y="67" width="18" height="29" rx="4" fill="#6366f1" />
          <rect x="220" y="74" width="16" height="22" rx="3" fill="#10b981" />
          {/* Shelf 3: Pill Packs */}
          <rect x="158" y="108" width="38" height="22" rx="4" fill="#E8F5EF" stroke="#087F5B" strokeWidth="1.5" />
          <circle cx="168" cy="115" r="3" fill="#087F5B" />
          <circle cx="177" cy="115" r="3" fill="#087F5B" />
          <circle cx="186" cy="115" r="3" fill="#087F5B" />
          <circle cx="168" cy="123" r="3" fill="#087F5B" />
          <circle cx="177" cy="123" r="3" fill="#087F5B" />
          <circle cx="186" cy="123" r="3" fill="#087F5B" />
          {/* Sealed AMC Pharmacy Bag */}
          <rect x="206" y="106" width="28" height="28" rx="4" fill="#12b886" />
          <path d="M214 106 C214 99 226 99 226 106" fill="none" stroke="#15324B" strokeWidth="2.5" />
          <path d="M217 120 h6 M220 117 v6" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          {/* Dispensary Counter */}
          <rect x="20" y="140" width="222" height="24" rx="6" fill="url(#museNavy3D)" />
        </g>
      )}

      {(portal === "billing" || portal === "reports" || portal === "admin" || portal === "dashboard" || portal === "welcome") && (
        <g>
          {/* Floating Medical Crest & Chart Card */}
          <rect x="154" y="34" width="82" height="106" rx="10" fill="#ffffff" stroke="#15324B" strokeWidth="2" filter="url(#museSoftShadow)" />
          <rect x="176" y="24" width="38" height="16" rx="5" fill="url(#museGreen3D)" />
          <circle cx="195" cy="64" r="14" fill="#E8F5EF" />
          <path d="M189 64 h12 M195 58 v12" stroke="#087F5B" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="168" y1="90" x2="222" y2="90" stroke="#15324B" strokeWidth="3" strokeLinecap="round" />
          <line x1="168" y1="102" x2="214" y2="102" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <line x1="168" y1="114" x2="220" y2="114" stroke="#12b886" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* ---------------- CORE MUSE AI CHARACTER (SAME IDENTITY EVERYWHERE) ---------------- */}
      <g className={isDancing ? "amc-muse-react-bounce" : "amc-muse-idle"} filter="url(#museSoftShadow)">
        {/* Cute 3D Shoes / Feet */}
        <ellipse cx="76" cy="156" rx="14" ry="7" fill="url(#museNavy3D)" />
        <ellipse cx="108" cy="156" rx="14" ry="7" fill="url(#museNavy3D)" />

        {/* Torso + Role Uniform Coat */}
        <path
          d="M58 104 C56 144 64 154 92 154 C120 154 128 144 126 104 Z"
          fill={portal === "reception" || portal === "billing" ? "url(#museGreen3D)" : "url(#museCoat3D)"}
          stroke="#94a3b8"
          strokeWidth="1.5"
        />
        {/* Collar & AMC Crest on Coat */}
        <path d="M78 102 L92 120 L106 102" fill="none" stroke="#15324B" strokeWidth="2.4" strokeLinejoin="round" />
        <line x1="92" y1="120" x2="92" y2="152" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="100" y="122" width="14" height="9" rx="2.5" fill="#087F5B" />
        <circle cx="107" cy="126.5" r="2" fill="#ffffff" />

        {/* Doctor Stethoscope */}
        {portal === "doctor" && (
          <g>
            <path d="M74 102 C74 134 110 134 110 102" fill="none" stroke="#15324B" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="92" cy="134" r="6" fill="#087F5B" stroke="#ffffff" strokeWidth="1.5" />
          </g>
        )}

        {/* Protective Lab Gloves on Arms */}
        <g>
          {/* Left Arm */}
          <ellipse
            cx="54"
            cy="122"
            rx="11"
            ry="7"
            transform="rotate(-24 54 122)"
            fill={portal === "lab" ? "#6ee7b7" : "url(#museHead3D)"}
            stroke="#94a3b8"
            strokeWidth="1.4"
          />
          {/* Right Expressive Arm (Waves, Thumbs-Up, or Holds Prop) */}
          <g className="amc-muse-arm">
            <ellipse
              cx="131"
              cy={reaction === "wave" || reaction === "celebrate" ? "102" : "120"}
              rx="12"
              ry="7.5"
              transform={reaction === "wave" || reaction === "celebrate" ? "rotate(-35 131 102)" : "rotate(18 131 120)"}
              fill={portal === "lab" ? "#6ee7b7" : "url(#museHead3D)"}
              stroke="#94a3b8"
              strokeWidth="1.4"
            />
            {reaction === "thumbs-up" && (
              <g transform="translate(136, 94)">
                <circle cx="10" cy="10" r="10" fill="#087F5B" />
                <text x="5" y="14" fontSize="11" fill="#ffffff">👍</text>
              </g>
            )}
          </g>
        </g>

        {/* Muse Head (Tilts on thinking/confused) */}
        <g transform={headTilt}>
          {/* Dual-tone AI Ear Pods / Glowing Mint Glow */}
          <circle cx="46" cy="70" r="13" fill="url(#museNavy3D)" />
          <circle cx="46" cy="70" r="7" fill="#34d399" className="amc-muse-glow" />
          <circle cx="138" cy="70" r="13" fill="url(#museNavy3D)" />
          <circle cx="138" cy="70" r="7" fill="#34d399" className="amc-muse-glow" />

          {/* Reception Headset Boom */}
          {portal === "reception" && (
            <g>
              <path d="M46 62 C46 28 138 28 138 62" fill="none" stroke="#15324B" strokeWidth="3.5" />
              <path d="M46 76 Q58 92 78 93" fill="none" stroke="#15324B" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="79" cy="93" r="3" fill="#087F5B" />
            </g>
          )}

          {/* Top Mint AI Crest */}
          <rect x="85" y="24" width="14" height="12" rx="6" fill="url(#museGreen3D)" />
          <circle cx="92" cy="24" r="4" fill="#34d399" />

          {/* 3D Rounded Volumetric Head Shell */}
          <rect x="48" y="34" width="88" height="72" rx="34" fill="url(#museHead3D)" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* Dark Navy 3D Glossy Face Visor */}
          <rect x="57" y="47" width="70" height="48" rx="22" fill="url(#museVisor3D)" />
          {/* Visor Specular Gloss */}
          <ellipse cx="78" cy="54" rx="18" ry="4" fill="#ffffff" opacity="0.16" />

          {/* Rosy Cheeks */}
          <ellipse cx="67" cy="78" rx="6" ry="3.5" fill="#f472b6" opacity="0.65" />
          <ellipse cx="117" cy="78" rx="6" ry="3.5" fill="#f472b6" opacity="0.65" />

          {/* Expressive 3D Eyes */}
          {isSquintHappy ? (
            <>
              <path d="M68 68 Q75 60 82 68" fill="none" stroke="#6ee7b7" strokeWidth="3.4" strokeLinecap="round" />
              <path d="M102 68 Q109 60 116 68" fill="none" stroke="#6ee7b7" strokeWidth="3.4" strokeLinecap="round" />
            </>
          ) : isSleepy ? (
            <>
              <path d="M68 68 Q75 72 82 68" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
              <path d="M102 68 Q109 72 116 68" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <g className="amc-muse-eye">
              <circle cx="75" cy="67" r={isWideEyes ? 8.5 : 7} fill="#ffffff" />
              <circle cx="76" cy="67" r={isWideEyes ? 4.8 : 4.2} fill="#10b981" />
              <circle cx="77.5" cy="65" r="2" fill="#ffffff" />

              <circle cx="109" cy="67" r={isWideEyes ? 8.5 : 7} fill="#ffffff" />
              <circle cx="110" cy="67" r={isWideEyes ? 4.8 : 4.2} fill="#10b981" />
              <circle cx="111.5" cy="65" r="2" fill="#ffffff" />
            </g>
          )}

          {/* Expressive Mouth */}
          {reaction === "surprised" ? (
            <ellipse cx="92" cy="83" rx="4.5" ry="5.5" fill="#f472b6" />
          ) : isThinking ? (
            <path d="M86 83 Q92 80 98 84" fill="none" stroke="#e8f5ef" strokeWidth="2.4" strokeLinecap="round" />
          ) : isSleepy ? (
            <circle cx="92" cy="83" r="3" fill="#e8f5ef" opacity="0.85" />
          ) : (
            <path d="M84 81 Q92 89 100 81" fill="none" stroke="#6ee7b7" strokeWidth="2.8" strokeLinecap="round" />
          )}

          {/* Safety Glasses for Lab */}
          {portal === "lab" && (
            <g>
              <rect x="61" y="56" width="26" height="19" rx="6" fill="#bae6fd" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="2" />
              <rect x="97" y="56" width="26" height="19" rx="6" fill="#bae6fd" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="2" />
              <line x1="87" y1="65" x2="97" y2="65" stroke="#38bdf8" strokeWidth="2" />
            </g>
          )}
        </g>
      </g>

      {/* ---------------- REACTION SPARKLE OVERLAYS ---------------- */}
      {reaction === "heart" && (
        <g className="amc-muse-sparkle" fontSize="17" fontWeight="bold">
          <text x="26" y="42" fill="#ec4899">♥</text>
          <text x="134" y="34" fill="#10b981">♥</text>
          <text x="48" y="24" fill="#f43f5e">♥</text>
        </g>
      )}
      {(reaction === "celebrate" || reaction === "happy-dance" || reaction === "encourage") && (
        <g className="amc-muse-sparkle" fontSize="16" fontWeight="bold">
          <text x="24" y="40" fill="#f59e0b">★</text>
          <text x="136" y="32" fill="#10b981">♪</text>
          <text x="44" y="22" fill="#0ea5e9">✦</text>
          <text x="116" y="20" fill="#f59e0b">★</text>
        </g>
      )}
      {reaction === "sleepy" && (
        <g className="amc-muse-sparkle" fontSize="14" fontWeight="bold" fill="#64748b">
          <text x="128" y="38">Z</text>
          <text x="140" y="26">z</text>
        </g>
      )}
      {(reaction === "thinking" || reaction === "confused") && (
        <g className="amc-muse-sparkle" fontSize="16" fontWeight="bold" fill="#087F5B">
          <text x="132" y="34">?</text>
          <text x="28" y="36">?</text>
        </g>
      )}
    </svg>
  );
}
