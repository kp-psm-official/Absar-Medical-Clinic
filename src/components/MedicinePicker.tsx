"use client";

import { useEffect, useRef, useState } from "react";

type Med = { id: number; brandName: string; generic: string; strength: string; category: string; dosageForm: string; price: number; packSize: string; stock: number };

// Searchable medicine picker. The pharmacy catalogue holds 20,000+
// DRAP-priced packs, so it is never rendered as a <select> — the
// doctor/pharmacist types a few letters and picks from the matching
// results (GET /api/medicines). For doctors who are not main doctors,
// `categories` limits the search to their own speciality's medicines.
export default function MedicinePicker({
  name,
  categories,
  placeholder = "Type a medicine name or formula…",
  required = false,
}: {
  name: string;
  categories?: string[];
  placeholder?: string;
  required?: boolean;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Med[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Med | null>(null);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) { setResults([]); setOpen(false); return; }
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: q.trim(), perPage: "8" });
        if (categories && categories.length > 0) params.set("cats", categories.join(","));
        const res = await fetch(`/api/medicines?${params}`);
        const data = await res.json();
        setResults(data.items || []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [q, categories]);

  function pick(m: Med) {
    setSelected(m);
    setQ(`${m.brandName} ${m.strength}`.trim());
    setOpen(false);
  }

  function clear() {
    setSelected(null);
    setQ("");
    setResults([]);
  }

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected ? selected.id : ""} required={required && !selected} />
      <div className="flex gap-1">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); if (selected) setSelected(null); }}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          placeholder={placeholder}
          className="flex-1 border rounded p-2 min-w-0"
          autoComplete="off"
        />
        {selected && (
          <button type="button" onClick={clear} className="text-sm font-bold text-slate-500 px-2" title="Clear medicine">×</button>
        )}
      </div>
      {loading && <div className="text-xs text-slate-500 mt-1">Searching…</div>}
      {selected && (
        <div className="text-xs text-slate-600 mt-1">
          {selected.brandName} — {selected.generic} {selected.strength} · Rs {selected.price} / {selected.packSize} · stock {selected.stock}
        </div>
      )}
      {open && results.length > 0 && (
        <div className="absolute z-20 left-0 right-0 mt-1 border rounded-lg bg-white shadow-lg max-h-64 overflow-auto">
          {results.map((m) => (
            <button key={m.id} type="button" onClick={() => pick(m)} className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-sm border-b last:border-b-0">
              <b>{m.brandName}</b> {m.strength} <span className="text-slate-500">— {m.generic} · {m.dosageForm} · Rs {m.price} / {m.packSize} · stock {m.stock}</span>
            </button>
          ))}
        </div>
      )}
      {open && q.trim().length >= 2 && results.length === 0 && !loading && (
        <div className="absolute z-20 left-0 right-0 mt-1 border rounded-lg bg-white shadow-lg px-3 py-2 text-sm text-slate-500">No medicine found for “{q}”.</div>
      )}
    </div>
  );
}
