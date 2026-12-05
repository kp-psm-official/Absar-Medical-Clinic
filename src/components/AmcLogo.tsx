"use client";

import { useId } from "react";

// Full-motion vector logo for Absar Medical Clinic without any slogan.
// Every visual element (medical cross, human head, cradling arms, base wave,
// individual ABSAR letters, MEDICAL CLINIC words, and accent rule) uses its
// own SVG element so CSS transforms animate reliably in all browsers.
export default function AmcLogo({
  className = "h-14 sm:h-16 md:h-[72px] w-auto",
  animated = true,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `amc-grad-${uid}`;
  const anim = animated ? "amc-logo-live" : "";

  const absarLetters = [
    { ch: "A", x: 248, cls: "amc-logo-l1" },
    { ch: "B", x: 314, cls: "amc-logo-l2" },
    { ch: "S", x: 378, cls: "amc-logo-l3" },
    { ch: "A", x: 438, cls: "amc-logo-l4" },
    { ch: "R", x: 504, cls: "amc-logo-l5" },
  ];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 860 220"
      role="img"
      aria-label="Absar Medical Clinic"
      className={`${className} ${anim} select-none`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#18B66A" />
          <stop offset="100%" stopColor="#087B59" />
        </linearGradient>
      </defs>

      {/* Emblem mark */}
      <g transform="translate(14 14) scale(1.06)">
        <g className="amc-logo-cross">
          <path
            d="M100 14c-8 0-14 6-14 14v24H62c-8 0-14 6-14 14v30c0 8 6 14 14 14h24v24c0 8 6 14 14 14h30c8 0 14-6 14-14v-24h24c8 0 14-6 14-14V66c0-8-6-14-14-14h-24V28c0-8-6-14-14-14z"
            fill={`url(#${gradId})`}
          />
        </g>
        <circle className="amc-logo-head" cx="115" cy="68" r="10.5" fill="#ffffff" />
        <path
          className="amc-logo-arms"
          d="M78 92c15 2 28 11 37 26 9-15 22-24 37-26-13 10-22 23-27 40l-10 20-10-20c-5-17-14-30-27-40z"
          fill="#ffffff"
        />
        <path
          className="amc-logo-wave"
          d="M40 166c29-14 59-16 90-8 22 6 43 6 63-2"
          fill="none"
          stroke="#18B66A"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
      </g>

      {/* Wordmark: every letter & word as its own animated <text>, no slogan */}
      <g
        fontFamily="var(--font-inter), Arial, Helvetica, sans-serif"
        fontSize="84"
        fontWeight="800"
        fill="#123B57"
      >
        {absarLetters.map((item) => (
          <text key={item.cls} x={item.x} y="112" className={item.cls}>
            {item.ch}
          </text>
        ))}
      </g>

      <g
        fontFamily="var(--font-inter), Arial, Helvetica, sans-serif"
        fontSize="52"
        fontWeight="700"
        letterSpacing="3"
        fill="#087B59"
      >
        <text x="250" y="176" className="amc-logo-sub1">
          MEDICAL
        </text>
        <text x="530" y="176" className="amc-logo-sub2">
          CLINIC
        </text>
      </g>

      <line
        className="amc-logo-rule"
        x1="250"
        y1="196"
        x2="785"
        y2="196"
        stroke="#18B66A"
        strokeWidth="4"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}
