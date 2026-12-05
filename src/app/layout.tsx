import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import ContactForm from "@/components/ContactForm";
import BackToTop from "@/components/BackToTop";
import { cookies } from "next/headers";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["600", "700"],
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Absar Medical Clinic (AMC) | Healthcare in Rustam, Mardan",
  description:
    "Family medicine, pediatrics, cardiology, gynecology, diagnostic laboratory, and DRAP-priced in-house pharmacy under one roof in Rustam, Mardan, Khyber Pakhtunkhwa.",
  icons: {
    icon: "/favicon.ico?v=2",
    shortcut: "/favicon.ico?v=2",
    apple: "/favicon.png?v=2",
  },
};

const MENU = [
  { href: "/#about", label: "About" },
  { href: "/#departments", label: "Departments" },
  { href: "/#services", label: "Services" },
  { href: "/#patient-info", label: "Visit Guide" },
  { href: "/#why-amc", label: "Pricing" },
  { href: "/#careers", label: "Careers" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const staffCookie = cookies().get("amc-staff")?.value || "";
  const staffName = staffCookie ? decodeURIComponent(staffCookie.split(":").slice(2).join(":")) : "";

  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${inter.variable} min-h-screen flex flex-col bg-white text-amc-navy`}>
        <header className="sticky top-0 z-40 no-print">
          {/* Top clinical utility bar: essential phone, OPD hours, and location */}
          <div className="bg-amc-navy text-white border-b border-white/10">
            <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs font-medium text-white/90">
              <a
                href="tel:03121234567"
                className="inline-flex items-center gap-1.5 hover:text-emerald-300 transition font-semibold"
              >
                <svg className="w-3.5 h-3.5 text-emerald-300 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
                </svg>
                <span>Clinic Desk: 0312-1234567</span>
              </a>
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-emerald-300 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                </svg>
                <span>OPD: Mon – Sat, 9:00 AM – 6:00 PM</span>
                <span className="hidden sm:inline text-white/60">· Sunday Closed</span>
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 ml-auto text-white/85">
                <svg className="w-3.5 h-3.5 text-emerald-300 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clipRule="evenodd" />
                </svg>
                <span>Rustam, Mardan, Khyber Pakhtunkhwa</span>
              </span>
            </div>
          </div>

          {/* Primary navigation */}
          <div className="bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200/80">
            <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center gap-4">
              <Link href="/" className="flex items-center shrink-0" aria-label="Absar Medical Clinic home">
                <Image src="/logo.png" alt="Absar Medical Clinic logo" width={164} height={49} priority />
              </Link>

              <nav aria-label="Primary" className="hidden lg:flex items-center gap-1 text-sm font-semibold text-amc-navy mx-auto">
                <Link href="/" className="px-3 py-2 rounded-lg hover:bg-amc-light/70 hover:text-amc-dark transition">
                  Home
                </Link>
                {MENU.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    className="px-3 py-2 rounded-lg hover:bg-amc-light/70 hover:text-amc-dark transition"
                  >
                    {m.label}
                  </Link>
                ))}
              </nav>

              <div className="ml-auto flex items-center gap-2 shrink-0">
                {staffName ? (
                  <>
                    <Link
                      href="/dashboard"
                      className="hidden sm:inline-flex items-center text-sm font-bold text-amc-dark bg-amc-light px-3.5 py-2 rounded-lg hover:bg-emerald-100 transition"
                    >
                      Dashboard
                    </Link>
                    <form action="/api/logout" method="post">
                      <button className="text-sm font-semibold text-amc-navy border border-slate-300 px-3 py-2 rounded-lg hover:bg-slate-50 transition">
                        Sign Out ({staffName})
                      </button>
                    </form>
                  </>
                ) : (
                  <Link
                    href="/staff-login"
                    className="hidden sm:inline-flex items-center text-sm font-semibold text-amc-navy border border-slate-300 px-3.5 py-2 rounded-lg hover:bg-slate-50 transition"
                  >
                    Staff Login
                  </Link>
                )}
                <Link
                  href="/appointments"
                  className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition shadow-sm"
                >
                  Book Appointment
                </Link>
              </div>
            </div>

            {/* Mobile horizontal menu */}
            <nav aria-label="Mobile" className="lg:hidden border-t border-slate-100 bg-slate-50/70">
              <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs font-semibold text-amc-navy">
                <Link href="/" className="px-2.5 py-1.5 rounded-md hover:bg-white">Home</Link>
                {MENU.map((m) => (
                  <Link key={m.href} href={m.href} className="px-2.5 py-1.5 rounded-md hover:bg-white">
                    {m.label}
                  </Link>
                ))}
                {staffName ? (
                  <Link href="/dashboard" className="px-2.5 py-1.5 rounded-md bg-amc-light text-amc-dark font-bold">
                    Dashboard
                  </Link>
                ) : (
                  <Link href="/staff-login" className="px-2.5 py-1.5 rounded-md hover:bg-white">
                    Staff Login
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">{children}</main>

        <footer className="bg-amc-navy text-white no-print mt-auto">
          <div className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-2 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <div>
                <p className="font-display text-2xl font-bold text-white tracking-tight">
                  Absar Medical Clinic <span className="text-emerald-300">(AMC)</span>
                </p>
                <p className="text-xs font-bold tracking-widest text-emerald-300/90 uppercase mt-1">
                  Your Health, Our Priority
                </p>
              </div>
              <p className="text-sm text-white/80 leading-relaxed">
                Serving patients and families across Rustam, Mardan with coordinated doctor consultations, on-site laboratory testing, and genuine DRAP-priced medicines.
              </p>
              <div className="space-y-1.5 text-sm text-white/85 pt-1">
                <p><span className="text-white/60">Address:</span> Rustam, Mardan, Khyber Pakhtunkhwa</p>
                <p>
                  <span className="text-white/60">Phone:</span>{" "}
                  <a href="tel:03121234567" className="font-semibold text-emerald-300 hover:underline">
                    0312-1234567
                  </a>
                </p>
                <p><span className="text-white/60">OPD Hours:</span> Mon – Sat, 9:00 AM – 6:00 PM (Sun Closed)</p>
              </div>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-4">Quick Links</h3>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li><Link href="/" className="hover:text-emerald-300 transition">Home</Link></li>
                <li><Link href="/#about" className="hover:text-emerald-300 transition">About AMC</Link></li>
                <li><Link href="/#departments" className="hover:text-emerald-300 transition">Departments</Link></li>
                <li><Link href="/#patient-info" className="hover:text-emerald-300 transition">How a Visit Works</Link></li>
                <li><Link href="/#why-amc" className="hover:text-emerald-300 transition">Transparent Pricing</Link></li>
                <li><Link href="/appointments" className="hover:text-emerald-300 transition">Book Appointment</Link></li>
                <li><Link href="/staff-login" className="hover:text-emerald-300 transition">Staff Portal Login</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-4">Departments</h3>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li><Link href="/#departments" className="hover:text-emerald-300 transition">General Medicine</Link></li>
                <li><Link href="/#departments" className="hover:text-emerald-300 transition">Pediatrics</Link></li>
                <li><Link href="/#departments" className="hover:text-emerald-300 transition">Cardiology</Link></li>
                <li><Link href="/#departments" className="hover:text-emerald-300 transition">Gynecology</Link></li>
                <li><Link href="/#services" className="hover:text-emerald-300 transition">Diagnostic Laboratory</Link></li>
                <li><Link href="/#services" className="hover:text-emerald-300 transition">In-House Pharmacy</Link></li>
              </ul>
            </div>

            <div id="contact" className="lg:col-span-4 scroll-mt-24">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-4">Message Reception</h3>
              <ContactForm />
            </div>
          </div>

          <div className="border-t border-white/10">
            <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/65">
              <span>&copy; {new Date().getFullYear()} Absar Medical Clinic (AMC) &middot; Rustam, Mardan</span>
              <span>Reception &middot; Doctor &middot; Laboratory &middot; Billing &middot; Pharmacy</span>
            </div>
          </div>

          {/* Developer credit — preserved single developer credit on the site */}
          <div className="border-t border-white/10 bg-black/15">
            <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
              <a
                href="https://api.whatsapp.com/send/?phone=923189423685&text=Assalam+o+Alaikum%2C+I+came+from+the+ABSAR+MEDICAL+CLINIC+website%2C+i+need+some+help&type=phone_number&app_absent=0"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with Syed Abdur Rahman on WhatsApp"
                className="shrink-0"
              >
                <Image
                  src="/developer.jpg"
                  alt="Syed Abdur Rahman"
                  width={64}
                  height={64}
                  className="rounded-full w-16 h-16 object-cover ring-2 ring-emerald-300 hover:ring-white transition"
                />
              </a>
              <div>
                <p className="text-[11px] font-extrabold tracking-widest text-emerald-300 uppercase">
                  Developed by Syed Abdur Rahman
                </p>
                <a
                  href="https://api.whatsapp.com/send/?phone=923189423685&text=Assalam+o+Alaikum%2C+I+came+from+the+ABSAR+MEDICAL+CLINIC+website%2C+i+need+some+help&type=phone_number&app_absent=0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display text-lg font-bold text-white hover:text-emerald-300 transition"
                >
                  Syed Abdur Rahman
                </a>
                <p className="text-xs text-white/75 mt-0.5">Web Developer &amp; Designer</p>
              </div>
            </div>
          </div>
        </footer>
        <BackToTop />
      </body>
    </html>
  );
}
