import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import RoleSwitcher from "@/components/RoleSwitcher";

export const metadata: Metadata = {
  title: "ABSAR MEDICAL CLINIC (AMC) - Hospital Management System",
  description: "Reception, Doctor, Laboratory, Pharmacy, Billing and online appointments for ABSAR MEDICAL CLINIC, Pakistan.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/favicon.png",
  },
};

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/reception", label: "Reception" },
  { href: "/appointments", label: "Appointments" },
  { href: "/doctor", label: "Doctor" },
  { href: "/lab", label: "Laboratory" },
  { href: "/billing", label: "Billing" },
  { href: "/pharmacy", label: "Pharmacy" },
  { href: "/setup", label: "Setup" },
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
            <div className="ml-auto">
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
          ABSAR MEDICAL CLINIC (AMC) &middot; YOUR HEALTH, OUR PRIORITY &middot; Demo login: pick a role above, no password needed for local testing.
        </footer>
      </body>
    </html>
  );
}
