"use client";

import { useId } from "react";

// 3D Pro Animated Vector Logo for Absar Medical Clinic (AMC).
// Multi-layered 3D extrusion on the emblem and wordmark, specular sheen sweep,
// orbital pulse ring, and individual motion on every element — without slogan text.
export default function AmcLogo({
  className = "h-14 sm:h-16 md:h-[70px] w-auto",
  animated = true,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `amc-3d-grad-${uid}`;
  const bevelId = `amc-3d-bevel-${uid}`;
  const sheenId = `amc-3d-sheen-${uid}`;
  const clipId = `amc-3d-clip-${uid}`;
  const anim = animated ? "amc-logo-live" : "";

  const absarLetters = [
    { ch: "A", x: 256, cls: "amc-logo-l1" },
    { ch: "B", x: 322, cls: "amc-logo-l2" },
    { ch: "S", x: 386, cls: "amc-logo-l3" },
    { ch: "A", x: 446, cls: "amc-logo-l4" },
    { ch: "R", x: 512, cls: "amc-logo-l5" },
  ];

  const crossPath =
    "M100 14c-8 0-14 6-14 14v24H62c-8 0-14 6-14 14v30c0 8 6 14 14 14h24v24c0 8 6 14 14 14h30c8 0 14-6 14-14v-24h24c8 0 14-6 14-14V66c0-8-6-14-14-14h-24V28c0-8-6-14-14-14z";

  return (
    <span className="inline-flex items-center amc-logo-3d-wrap">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 880 226"
        role="img"
        aria-label="Absar Medical Clinic"
        className={`${className} ${anim} select-none`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1AD17A" />
            <stop offset="55%" stopColor="#087F5B" />
            <stop offset="100%" stopColor="#05583F" />
          </linearGradient>
          <linearGradient id={bevelId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0D2C42" />
            <stop offset="100%" stopColor="#043D2C" />
          </linearGradient>
          <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={clipId}>
            <path d={crossPath} />
          </clipPath>
        </defs>

        {/* 3D Emblem Group */}
        <g transform="translate(18 14) scale(1.06)" className="amc-logo-emblem3d">
          {/* Orbital pulse ring */}
          <circle
            className="amc-logo-orbit"
            cx="115"
            cy="88"
            r="90"
            fill="none"
            stroke="#18B66A"
            strokeWidth="2.5"
            strokeDasharray="16 14"
            strokeOpacity="0.4"
          />

          {/* 3D Extruded Depth Base */}
          <path d={crossPath} transform="translate(6, 7)" fill={`url(#${bevelId})`} opacity="0.85" />
          <path d={crossPath} transform="translate(3, 3.5)" fill="#065940" opacity="0.9" />

          {/* Main Gradient Cross Face */}
          <path d={crossPath} fill={`url(#${gradId})`} stroke="#7CF0B6" strokeWidth="1.5" strokeOpacity="0.4" />

          {/* Animated Gloss Sweep inside Cross */}
          <g clipPath={`url(#${clipId})`}>
            <rect
              className="amc-logo-sheen"
              x="-40"
              y="0"
              width="65"
              height="200"
              fill={`url(#${sheenId})`}
            />
          </g>

          {/* Caring Human Symbol (Head + Cradling Arms) */}
          <circle cx="115" cy="68" r="10.5" transform="translate(1.5, 2)" fill="#043D2C" opacity="0.35" />
          <circle className="amc-logo-head" cx="115" cy="68" r="10.5" fill="#ffffff" />

          <path
            d="M78 92c15 2 28 11 37 26 9-15 22-24 37-26-13 10-22 23-27 40l-10 20-10-20c-5-17-14-30-27-40z"
            transform="translate(1.5, 2)"
            fill="#043D2C"
            opacity="0.35"
          />
          <path
            className="amc-logo-arms"
            d="M78 92c15 2 28 11 37 26 9-15 22-24 37-26-13 10-22 23-27 40l-10 20-10-20c-5-17-14-30-27-40z"
            fill="#ffffff"
          />

          {/* Flowing Lifeline Ribbon Wave */}
          <path
            className="amc-logo-wave"
            d="M36 168c30-15 62-17 94-8 23 6 44 6 65-2"
            fill="none"
            stroke="#18B66A"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
        </g>

        {/* 3D Layered Wordmark: ABSAR */}
        <g
          fontFamily="var(--font-inter), Arial, Helvetica, sans-serif"
          fontSize="84"
          fontWeight="800"
        >
          {absarLetters.map((item) => (
            <g key={item.cls} className={item.cls}>
              {/* 3D Extruded Shadow */}
              <text x={item.x + 3} y="116" fill="#0B1E2E" opacity="0.22">
                {item.ch}
              </text>
              {/* Foreground Letter */}
              <text x={item.x} y="112" fill="#15324B">
                {item.ch}
              </text>
            </g>
          ))}
        </g>

        {/* Subtitle: MEDICAL CLINIC */}
        <g
          fontFamily="var(--font-inter), Arial, Helvetica, sans-serif"
          fontSize="50"
          fontWeight="700"
          letterSpacing="3"
        >
          <text x="259" y="180" fill="#054C36" opacity="0.16" className="amc-logo-sub1">
            MEDICAL
          </text>
          <text x="257" y="177" fill="#087F5B" className="amc-logo-sub1">
            MEDICAL
          </text>

          <text x="537" y="180" fill="#054C36" opacity="0.16" className="amc-logo-sub2">
            CLINIC
          </text>
          <text x="535" y="177" fill="#087F5B" className="amc-logo-sub2">
            CLINIC
          </text>
        </g>

        <line
          className="amc-logo-rule"
          x1="257"
          y1="199"
          x2="800"
          y2="199"
          stroke="#18B66A"
          strokeWidth="4"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </svg>
    </span>
  );
}
