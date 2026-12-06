"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { canAccessPortal, type PortalKey, type StaffAuthRecord } from "@/lib/rbac";

const PORTALS: { key: PortalKey; href: string; label: string }[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard" },
  { key: "reception", href: "/reception", label: "Reception" },
  { key: "doctor", href: "/doctor", label: "Doctor" },
  { key: "lab", href: "/lab", label: "Laboratory" },
  { key: "billing", href: "/billing", label: "Billing" },
  { key: "pharmacy", href: "/pharmacy", label: "Pharmacy" },
  { key: "reports", href: "/reports", label: "Reports & Audit" },
  { key: "admin", href: "/admin", label: "Admin" },
];

export default function HmsNav({
  staff,
  role,
}: {
  staff?: StaffAuthRecord | null;
  role?: string;
}) {
  const pathname = usePathname() || "";
  const effectiveRole = staff?.role || role || "";

  const visiblePortals = staff
    ? PORTALS.filter((p) => canAccessPortal(staff, p.key))
    : PORTALS.filter((p) => p.key !== "admin" || effectiveRole === "ADMIN");

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-2.5 mb-5 flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="flex flex-wrap items-center gap-1.5">
        {visiblePortals.map((p) => {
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
      <div className="flex items-center gap-2">
        {staff?.name && (
          <span className="text-xs font-semibold text-slate-600 hidden sm:inline">
            {staff.name}
          </span>
        )}
        {effectiveRole && (
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amc-light text-amc-green">
            {effectiveRole}
          </span>
        )}
        <form action="/api/logout" method="post">
          <button className="text-xs font-bold text-slate-600 border border-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-50">
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );
}
