"use client";
import { useState } from "react";

// Simple carousel: 3 cards at a time on desktop, 1 on mobile.
// Same round arrow style is used for every carousel on the homepage.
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
  // Show 3 on desktop via a window of 3, 1 on mobile via overflow: we
  // render the window and let CSS hide the extra cards on small screens.
  const windowItems = [0, 1, 2].map((n) => children[(index + n) % count]);
  return (
    <div>
      <div className="flex justify-end gap-2 mb-3">
        <button
          type="button"
          onClick={prev}
          aria-label={`Previous ${label}`}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow text-amc-navy font-bold hover:bg-amc-green hover:text-white transition"
        >
          &larr;
        </button>
        <button
          type="button"
          onClick={next}
          aria-label={`Next ${label}`}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow text-amc-navy font-bold hover:bg-amc-green hover:text-white transition"
        >
          &rarr;
        </button>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {windowItems.map((item, i) => (
          <div key={i} className={i > 0 ? "hidden md:block" : ""}>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
