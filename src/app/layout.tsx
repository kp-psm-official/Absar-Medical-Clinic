import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import ContactForm from "@/components/ContactForm";
import BackToTop from "@/components/BackToTop";
import { cookies } from "next/headers";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", weight: ["600", "700"], display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "ABSAR MEDICAL CLINIC (AMC) - Hospital Management System",
  description: "Reception, Doctor, Laboratory, Pharmacy, Billing and online appointments for ABSAR MEDICAL CLINIC, Pakistan.",
  icons: {
    icon: "/favicon.ico?v=2",
    shortcut: "/favicon.ico?v=2",
    apple: "/favicon.png?v=2",
  },
};

const MENU = [
  { href: "/#about", label: "About" },
  { href: "/#services", label: "Services" },
  { href: "/#doctors", label: "Doctors" },
  { href: "/#patient-info", label: "Patient Information" },
  { href: "/#feedback", label: "Feedback" },
  { href: "/#careers", label: "Careers" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const staffCookie = cookies().get("amc-staff")?.value || "";
  const staffName = staffCookie ? decodeURIComponent(staffCookie.split(":").slice(2).join(":")) : "";
  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${inter.variable}`}>
        <header className="sticky top-0 z-40 no-print">
          {/* Navy utility bar: phone, hours, address — the details
              patients look for first, above the main header. */}
          <div className="bg-amc-navy text-white">
            <div className="max-w-6xl mx-auto px-3 py-1.5 flex flex-wrap items-center gap-x-5 gap-y-0.5 text-xs font-semibold">
              <span>Phone: 0312-1234567</span>
              <span>Mon – Sat: 9:00 AM – 6:00 PM</span>
              <span className="hidden sm:inline">Sunday: Closed</span>
              <span className="hidden md:inline ml-auto">Rustam, Mardan, Khyber Pakhtunkhwa</span>
            </div>
          </div>
          <div className="bg-white shadow-md border-b border-slate-100">
          <div className="max-w-6xl mx-auto px-3 py-2.5 flex flex-wrap items-center gap-3">
            <Link href="/" className="flex items-center gap-2" aria-label="ABSAR MEDICAL CLINIC home">
              <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC logo" width={170} height={51} priority />
            </Link>
            <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold text-amc-navy mx-auto">
              <Link href="/" className="px-3 py-1.5 rounded hover:text-amc-green hover:underline underline-offset-4">Home</Link>
              {MENU.map((m) => (
                <Link key={m.href} href={m.href} className="px-3 py-1.5 rounded hover:text-amc-green hover:underline underline-offset-4">
                  {m.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {staffName ? (
                <form action="/api/logout" method="post">
                  <button className="text-sm font-bold text-amc-navy border border-slate-300 px-3 py-1.5 rounded-lg hover:bg-slate-50">
                    Sign Out ({staffName})
                  </button>
                </form>
              ) : (
                <Link href="/staff-login" className="text-sm font-bold text-amc-navy border border-slate-300 px-3 py-1.5 rounded-lg hover:bg-slate-50">
                  Staff Login
                </Link>
              )}
              <Link href="/appointments" className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
                Book Appointment
              </Link>
            </div>
          </div>
          <nav className="lg:hidden border-t border-slate-100">
            <div className="max-w-6xl mx-auto px-3 py-2 flex gap-1 overflow-x-auto whitespace-nowrap text-sm font-semibold text-amc-navy">
              <Link href="/" className="px-2 py-1">Home</Link>
              {MENU.map((m) => (
                <Link key={m.href} href={m.href} className="px-2 py-1">{m.label}</Link>
              ))}
              <Link href="/staff-login" className="px-2 py-1">Staff Login</Link>
              <Link href="/dashboard" className="px-2 py-1">Dashboard</Link>
            </div>
          </nav>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-3 py-4">{children}</main>
        <footer className="bg-amc-navy text-white no-print">
          <div className="max-w-6xl mx-auto px-3 py-10 grid md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <p className="font-display text-xl font-bold text-white">ABSAR MEDICAL CLINIC <span className="text-emerald-300">(AMC)</span></p>
              <p className="text-sm text-white/80">
                ABSAR MEDICAL CLINIC (AMC) — a small, caring clinic in Mardan. Reception, doctor, laboratory, pharmacy and billing, one visit, one receipt, all in one place.
              </p>
              <p className="text-sm text-white/80">Mardan, Khyber Pakhtunkhwa, Pakistan</p>
              <p className="text-sm text-white/80">Phone: 0312-1234567</p>
              <p className="text-sm text-white/80">Mon – Sat: 9:00 AM – 6:00 PM · Sunday: Closed</p>
            </div>
            <div>
              <h3 className="font-extrabold mb-3">Quick Links</h3>
              <ul className="space-y-2 text-sm text-white/80">
                <li><Link href="/" className="hover:text-amc-green">Home</Link></li>
                <li><Link href="/#about" className="hover:text-amc-green">About</Link></li>
                <li><Link href="/#services" className="hover:text-amc-green">Services</Link></li>
                <li><Link href="/#doctors" className="hover:text-amc-green">Doctors</Link></li>
                <li><Link href="/appointments" className="hover:text-amc-green">Book Appointment Online</Link></li>
                <li><Link href="/staff-login" className="hover:text-amc-green">Staff Login</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-extrabold mb-3">Our Services</h3>
              <ul className="space-y-2 text-sm text-white/80">
                <li><Link href="/#services" className="hover:text-amc-green">General Checkup</Link></li>
                <li><Link href="/#services" className="hover:text-amc-green">Child Care</Link></li>
                <li><Link href="/#services" className="hover:text-amc-green">Heart Care</Link></li>
                <li><Link href="/#services" className="hover:text-amc-green">Laboratory Tests</Link></li>
                <li><Link href="/#services" className="hover:text-amc-green">Pharmacy</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-extrabold mb-3">Contact Us</h3>
              <ContactForm />
            </div>
          </div>
          <div className="border-t border-white/10">
            <div className="max-w-6xl mx-auto px-3 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
              <span>© {new Date().getFullYear()} ABSAR MEDICAL CLINIC (AMC) · YOUR HEALTH, OUR PRIORITY</span>
              <span>Reception · Doctor · Laboratory · Pharmacy · Billing</span>
            </div>
          </div>
          {/* Developer credit — the only developer credit on the site. */}
          <div className="border-t border-white/10">
            <div className="max-w-6xl mx-auto px-3 py-5 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
              <a
                href="https://api.whatsapp.com/send/?phone=923189423685&text=Assalam+o+Alaikum%2C+I+came+from+the+ABSAR+MEDICAL+CLINIC+website%2C+i+need+some+help&type=phone_number&app_absent=0"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with Syed Abdur Rahman on WhatsApp"
                className="shrink-0"
              >
                <Image src="/developer.jpg" alt="Syed Abdur Rahman" width={72} height={72} className="rounded-full w-[72px] h-[72px] object-cover ring-2 ring-emerald-300 hover:ring-white transition" />
              </a>
              <div>
                <p className="text-xs font-extrabold tracking-widest text-emerald-300 uppercase">Developed by Syed Abdur Rahman</p>
                <a
                  href="https://api.whatsapp.com/send/?phone=923189423685&text=Assalam+o+Alaikum%2C+I+came+from+the+ABSAR+MEDICAL+CLINIC+website%2C+i+need+some+help&type=phone_number&app_absent=0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display text-lg font-bold text-white hover:text-emerald-300 transition"
                >
                  Syed Abdur Rahman
                </a>
                <p className="text-sm text-white/80 mt-0.5">Web Developer &amp; Designer — built the ABSAR MEDICAL CLINIC website, including reception, doctor, laboratory, pharmacy and billing.</p>
              </div>
            </div>
          </div>
        </footer>
        <BackToTop />
      </body>
    </html>
  );
}
