"use client";

import { useState } from "react";

// Responsive clinical carousel: shows 3 cards on desktop, 2 on tablet, 1 on mobile,
// with clear step indicators and keyboard-accessible controls.
export default function HomeCarousel({
  children,
  label,
}: {
  children: React.ReactNode[];
  label: string;
}) {
  const [index, setIndex] = useState(0);
  const count = children.length;
  if (count === 0) return null;

  const prev = () => setIndex((i) => (i - 1 + count) % count);
  const next = () => setIndex((i) => (i + 1) % count);
  const visibleSlots = Math.min(3, count);
  const windowItems = Array.from({ length: visibleSlots }, (_, n) => ({
    key: `${(index + n) % count}`,
    node: children[(index + n) % count],
    slot: n,
  }));

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-1.5" aria-label={`${label} slide indicators`}>
          {children.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${label} item ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-amc-green" : "w-2 bg-slate-300 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label={`Previous ${label}`}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm text-amc-navy flex items-center justify-center hover:bg-amc-green hover:text-white hover:border-amc-green transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label={`Next ${label}`}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm text-amc-navy flex items-center justify-center hover:bg-amc-green hover:text-white hover:border-amc-green transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className={`grid gap-5 ${
          visibleSlots === 1
            ? "grid-cols-1 max-w-md mx-auto"
            : visibleSlots === 2
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {windowItems.map(({ key, node, slot }) => (
          <div
            key={key}
            className={
              slot === 0
                ? ""
                : slot === 1
                  ? "hidden md:block"
                  : "hidden lg:block"
            }
          >
            {node}
          </div>
        ))}
      </div>
    </div>
  );
}
