"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AmcLogo from "@/components/AmcLogo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/doctors", label: "Doctors" },
  { href: "/departments", label: "Departments" },
  { href: "/laboratory", label: "Laboratory" },
  { href: "/pharmacy-info", label: "Pharmacy" },
  { href: "/fees", label: "Fees" },
  { href: "/patient-info", label: "Patient Info" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader({
  staffName,
  phone = "0315-8306218",
  timings = "9:00 AM \u2013 6:00 PM, Monday to Saturday",
  address = "Shereen Khan Chowk, Rustam, District Mardan",
}: {
  staffName: string;
  phone?: string;
  timings?: string;
  address?: string;
}) {
  const pathname = usePathname() || "";
  const [menuOpen, setMenuOpen] = useState(false);

  // Remove header on all login pages.
  if (pathname.startsWith("/staff-login") || pathname.includes("login")) {
    return null;
  }

  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;

  return (
    <header className="sticky top-0 z-40 no-print">
      {/* Top clinical utility bar */}
      <div className="bg-amc-navy text-white border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-4 py-1.5 flex items-center justify-between gap-3 text-xs font-medium text-white/90">
          <div className="flex items-center gap-4 min-w-0">
            <a href={telHref} className="hover:text-emerald-300 transition font-semibold whitespace-nowrap">
              Clinic Desk: {phone}
            </a>
            <span className="hidden sm:inline text-white/75 whitespace-nowrap">{timings}</span>
          </div>
          <span className="hidden md:inline text-white/80 truncate">{address}</span>
        </div>
      </div>

      {/* Main header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3">
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center shrink-0 min-w-0"
            aria-label="Absar Medical Clinic home"
          >
            <AmcLogo className="h-12 sm:h-14 md:h-[62px] w-auto max-w-[205px] sm:max-w-none" />
          </Link>

          <nav aria-label="Primary" className="hidden 2xl:flex items-center gap-0.5 text-[13px] font-semibold text-amc-navy">
            {NAV_LINKS.map((m) => {
              const active = pathname === m.href;
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  className={`px-2.5 py-2 rounded-lg transition whitespace-nowrap ${
                    active ? "bg-amc-light text-amc-green font-bold" : "hover:bg-slate-100"
                  }`}
                >
                  {m.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {staffName ? (
              <>
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-flex items-center text-[13px] font-bold text-amc-green bg-amc-light px-3 py-2 rounded-lg hover:bg-emerald-100 transition whitespace-nowrap"
                >
                  HMS Dashboard
                </Link>
                <form action="/api/logout" method="post" className="hidden sm:block">
                  <button className="text-[13px] font-semibold text-amc-navy border border-slate-300 px-3 py-2 rounded-lg hover:bg-slate-50 transition whitespace-nowrap">
                    Sign Out ({staffName})
                  </button>
                </form>
              </>
            ) : (
              <Link
                href="/staff-login"
                className="hidden sm:inline-flex items-center text-[13px] font-semibold text-amc-navy border border-slate-300 px-3 py-2 rounded-lg hover:bg-slate-50 transition whitespace-nowrap"
              >
                Staff Login
              </Link>
            )}

            <Link
              href="/appointments"
              className="bg-amc-green text-white px-3.5 sm:px-4 py-2.5 rounded-lg font-bold text-xs sm:text-[13px] hover:bg-amc-dark transition whitespace-nowrap"
            >
              <span className="sm:hidden">Book</span>
              <span className="hidden sm:inline">Book Appointment</span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="2xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-300 text-amc-navy hover:bg-slate-50 transition"
            >
              {menuOpen ? (
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 5A.75.75 0 012.75 9h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 9.75zm0 5a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75a.75.75 0 01-.75-.75z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer */}
        {menuOpen && (
          <nav
            aria-label="Mobile"
            className="2xl:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-md"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {NAV_LINKS.map((m) => (
                <Link
                  key={m.href}
                  href={m.href}
                  onClick={() => setMenuOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-semibold ${
                    pathname === m.href ? "bg-amc-light text-amc-green font-bold" : "text-amc-navy hover:bg-slate-50"
                  }`}
                >
                  {m.label}
                </Link>
              ))}
            </div>
            <div className="pt-2.5 mt-2 border-t border-slate-200 grid sm:grid-cols-2 gap-2">
              {staffName ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-bold bg-amc-light text-amc-green text-center"
                  >
                    HMS Dashboard
                  </Link>
                  <form action="/api/logout" method="post">
                    <button className="w-full px-3 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 text-amc-navy">
                      Sign Out ({staffName})
                    </button>
                  </form>
                </>
              ) : (
                <Link
                  href="/staff-login"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 text-amc-navy text-center"
                >
                  Staff Login
                </Link>
              )}
              <Link
                href="/appointments"
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-bold bg-amc-green text-white text-center"
              >
                Book an Appointment
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
