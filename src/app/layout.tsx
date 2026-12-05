import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import RoleSwitcher from "@/components/RoleSwitcher";

export const metadata: Metadata = {
  title: "ABSAR MEDICAL CLINIC (AMC) - Hospital Management System",
  description: "Reception, Doctor, Laboratory, Pharmacy, Billing and online appointments for ABSAR MEDICAL CLINIC, Pakistan.",
  icons: {
    icon: "/favicon.ico?v=2",
    shortcut: "/favicon.ico?v=2",
    apple: "/favicon.png?v=2",
  },
};

const NAV = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/reception", label: "Reception" },
  { href: "/appointments", label: "Book Appointment" },
  { href: "/doctor", label: "Doctor" },
  { href: "/lab", label: "Laboratory" },
  { href: "/billing", label: "Billing" },
  { href: "/pharmacy", label: "Pharmacy" },
  { href: "/admin", label: "Admin" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="bg-amc-navy text-white no-print">
          <div className="max-w-6xl mx-auto px-3 py-3 flex flex-wrap items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <span className="bg-white rounded-lg p-1 inline-flex">
                <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC logo" width={180} height={54} priority />
              </span>
            </Link>
            <div className="leading-tight">
              <div className="font-extrabold text-lg">ABSAR MEDICAL CLINIC</div>
              <div className="text-xs tracking-widest text-emerald-300">AMC &middot; YOUR HEALTH, OUR PRIORITY</div>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <a href="/staff-login" className="bg-white text-amc-navy px-3 py-1.5 rounded-lg font-bold text-sm">Staff Login</a>
              <a href="/appointments" className="bg-amc-green text-white px-3 py-1.5 rounded-lg font-bold text-sm">Book Appointment Online</a>
              <RoleSwitcher />
            </div>
          </div>
          <nav className="bg-amc-dark">
            <div className="max-w-6xl mx-auto px-3 py-2 flex gap-1 overflow-x-auto whitespace-nowrap text-sm">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="px-3 py-1 rounded hover:bg-white/20 font-semibold">
                  {n.label}
                </Link>
              ))}
            </div>
          </nav>
        </header>
        <main className="max-w-6xl mx-auto px-3 py-4">{children}</main>
        <footer className="max-w-6xl mx-auto px-3 pb-6 text-center text-xs text-slate-500 no-print">
          ABSAR MEDICAL CLINIC (AMC) &middot; YOUR HEALTH, OUR PRIORITY &middot; Staff login PIN is set by Admin (default 1234 for seeded staff). Demo role picker is for testing only.
        </footer>
      </body>
    </html>
  );
}
