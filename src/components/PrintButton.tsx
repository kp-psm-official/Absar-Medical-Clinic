"use client";

export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">
      Print receipt
    </button>
  );
}
