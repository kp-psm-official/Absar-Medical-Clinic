"use client";

import { useMemo, useState } from "react";
import { pkr } from "@/lib/utils";

export interface SelectableLabTest {
  id: number;
  name: string;
  category: string;
  price: number;
}

export default function LabTestSelector({
  tests,
  placeholder = "Search lab tests by name or category…",
  emptyText = "No matching lab tests found.",
}: {
  tests: SelectableLabTest[];
  placeholder?: string;
  emptyText?: string;
}) {
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const normalizedQ = query.trim().toLowerCase();
  const visibleCount = useMemo(() => {
    if (!normalizedQ) return tests.length;
    return tests.filter(
      (t) =>
        t.name.toLowerCase().includes(normalizedQ) ||
        t.category.toLowerCase().includes(normalizedQ)
    ).length;
  }, [tests, normalizedQ]);

  function toggle(id: number, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-[210px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs sm:text-sm bg-white"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-xs font-bold text-slate-600 border border-slate-300 rounded px-2.5 py-1.5 hover:bg-slate-50"
          >
            Clear
          </button>
        )}
        <span className="text-xs font-semibold text-amc-navy bg-slate-100 px-2.5 py-1 rounded-full">
          {selectedIds.length} selected &middot; {visibleCount}/{tests.length} shown
        </span>
      </div>

      <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto p-1 border border-slate-100 rounded-lg bg-slate-50/60">
        {tests.map((t) => {
          const matches =
            !normalizedQ ||
            t.name.toLowerCase().includes(normalizedQ) ||
            t.category.toLowerCase().includes(normalizedQ);
          const isChecked = selectedIds.includes(t.id);

          return (
            <label
              key={t.id}
              className={`${
                matches ? "inline-flex" : "hidden"
              } items-center gap-1.5 text-xs border rounded px-2.5 py-1.5 cursor-pointer transition ${
                isChecked
                  ? "bg-amc-green text-white border-amc-green font-bold"
                  : "bg-white hover:bg-emerald-50 border-slate-200 text-slate-800"
              }`}
            >
              <input
                type="checkbox"
                name="labTestId"
                value={t.id}
                checked={isChecked}
                onChange={(e) => toggle(t.id, e.target.checked)}
                className="accent-emerald-700"
              />
              <span>
                {t.name} ({t.category}) &mdash; {pkr(t.price)}
              </span>
            </label>
          );
        })}
        {visibleCount === 0 && (
          <div className="text-xs text-slate-500 p-2">{emptyText}</div>
        )}
      </div>
    </div>
  );
}
