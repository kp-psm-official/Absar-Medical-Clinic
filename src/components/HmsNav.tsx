"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PORTALS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/reception", label: "Reception" },
  { href: "/doctor", label: "Doctor" },
  { href: "/lab", label: "Laboratory" },
  { href: "/billing", label: "Billing" },
  { href: "/pharmacy", label: "Pharmacy" },
  { href: "/admin", label: "Admin", adminOnly: true },
];

export default function HmsNav({ role }: { role?: string }) {
  const pathname = usePathname() || "";

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-2.5 mb-5 flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="flex flex-wrap items-center gap-1.5">
        {PORTALS.filter((p) => !p.adminOnly || role === "ADMIN" || !role).map((p) => {
          const active = pathname === p.href || pathname.startsWith(p.href + "/");
          return (
            <Link
              key={p.href}
              href={p.href}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                active
                  ? "bg-amc-navy text-white"
                  : "text-amc-navy bg-slate-50 hover:bg-amc-light hover:text-amc-green"
              }`}
            >
              {p.label}
            </Link>
          );
        })}
      </div>
      {role && (
        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amc-light text-amc-green">
          Role: {role}
        </span>
      )}
    </div>
  );
}
