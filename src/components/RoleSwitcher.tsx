"use client";

import { useEffect, useState } from "react";

const ROLES = ["Reception", "Doctor", "Lab", "Pharmacy", "Admin"];

export default function RoleSwitcher() {
  const [role, setRole] = useState("Reception");
  useEffect(() => {
    const saved = localStorage.getItem("amc-role");
    if (saved) setRole(saved);
  }, []);
  function pick(r: string) {
    setRole(r);
    localStorage.setItem("amc-role", r);
  }
  return (
    <div className="flex flex-wrap gap-1 text-xs">
      <span className="self-center mr-1 text-white/80">Demo role:</span>
      {ROLES.map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => pick(r)}
          className={
            "px-2 py-1 rounded-full font-semibold " +
            (role === r ? "bg-white text-amc-navy" : "bg-white/20 text-white hover:bg-white/30")
          }
        >
          {r}
        </button>
      ))}
    </div>
  );
}
