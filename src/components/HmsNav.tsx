"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { canAccessPortal, type PortalKey, type StaffAuthRecord } from "@/lib/rbac";
import type { TickerTaskItem } from "@/lib/ticker";
import RoleMuseMascot from "@/components/RoleMuseMascot";
import type { MusePortal } from "@/lib/muse-config";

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

function inferMusePortal(pathname: string, role: string): MusePortal {
  if (pathname.startsWith("/reception")) return "reception";
  if (pathname.startsWith("/doctor")) return "doctor";
  if (pathname.startsWith("/lab")) return "lab";
  if (pathname.startsWith("/pharmacy")) return "pharmacy";
  if (pathname.startsWith("/billing")) return "billing";
  if (pathname.startsWith("/reports")) return "reports";
  if (pathname.startsWith("/admin")) return "admin";
  switch (role) {
    case "RECEPTIONIST":
      return "reception";
    case "DOCTOR":
      return "doctor";
    case "LAB":
      return "lab";
    case "PHARMACIST":
      return "pharmacy";
    case "ACCOUNTANT":
      return "reports";
    default:
      return "dashboard";
  }
}

function VerifiedBlueTick() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 shrink-0 text-sky-500"
      aria-label="Verified staff"
      role="img"
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path
        d="M8.5 12.3l2.3 2.3 4.8-5.1"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function HmsNav({
  staff,
  role,
  showMascot = true,
}: {
  staff?: StaffAuthRecord | null;
  role?: string;
  // Doctor Portal hides the old 3D characters (the video is shown there
  // instead). Every other portal keeps the mascot unless it opts out.
  showMascot?: boolean;
}) {
  const pathname = usePathname() || "";
  const effectiveRole = staff?.role || role || "";
  const [tasks, setTasks] = useState<TickerTaskItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadTicker() {
      try {
        const res = await fetch("/api/hms/ticker", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
        }
      } catch {
        /* ignore offline/transient fetch errors */
      }
    }
    loadTicker();
    const timer = setInterval(loadTicker, 25000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pathname]);

  const visiblePortals = staff
    ? PORTALS.filter((p) => canAccessPortal(staff, p.key))
    : PORTALS.filter((p) => p.key !== "admin" || effectiveRole === "ADMIN");

  const musePortal = inferMusePortal(pathname, effectiveRole);
  const initials = (staff?.name || effectiveRole || "AMC")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="space-y-3 no-print">
      {/* Slim Remaining-Tasks Train Strip */}
      <div className="bg-amc-navy text-white rounded-xl overflow-hidden border border-amc-navy shadow-sm">
        <div className="h-7 px-3 flex items-center gap-2 text-xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amc-green text-white shrink-0">
            Tasks Train
          </span>
          {tasks === null ? (
            <span className="text-slate-300 truncate">Checking live clinic tasks…</span>
          ) : tasks.length === 0 ? (
            <span className="text-emerald-300 font-bold truncate">
              &#10003; All is done &mdash; no remaining pending tasks across departments.
            </span>
          ) : (
            <div className="amc-train-viewport flex-1 overflow-hidden relative">
              <div className="amc-train-track items-center gap-4 whitespace-nowrap">
                {[...tasks, ...tasks].map((t, idx) => (
                  <Link
                    key={`${t.id}-${idx}`}
                    href={t.href}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
                      t.urgent
                        ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                        : "bg-white/10 text-emerald-100 hover:bg-white/20"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <span>{t.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Portal Nav + Staff Avatar (Green Active Status & Blue Tick) */}
      <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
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

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Staff Profile Avatar with Green Active Dot & Blue Verified Tick */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full pl-1 pr-3 py-1">
            <div className="relative shrink-0">
              {staff?.photoUrl ? (
                <img
                  src={staff.photoUrl}
                  alt={staff.name}
                  className="w-8 h-8 rounded-full object-cover border border-slate-300"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-amc-navy text-white text-xs font-extrabold flex items-center justify-center">
                  {initials || "ST"}
                </div>
              )}
              <span
                title="Active Account"
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
              />
            </div>

            <div className="leading-tight">
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold text-amc-navy">
                  {staff?.name || effectiveRole}
                </span>
                <VerifiedBlueTick />
              </div>
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="font-bold text-emerald-700">Active</span>
                <span className="text-slate-400">&middot;</span>
                <span className="font-bold uppercase text-slate-600">{effectiveRole}</span>
              </div>
            </div>
          </div>

          <form action="/api/logout" method="post">
            <button className="text-xs font-bold text-slate-600 border border-slate-300 px-3 py-1.5 rounded-lg hover:bg-slate-50">
              Sign Out
            </button>
          </form>
        </div>
      </div>

      {/* Role-Specific Animated Interactive Floating Muse AI */}
      {showMascot && <RoleMuseMascot portal={musePortal} variant="floating" tasks={tasks} />}
    </div>
  );
}
