"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ContactForm from "@/components/ContactForm";

type FooterProps = {
  phone?: string;
  address?: string;
  timings?: string;
};

export default function SiteFooter({
  phone = "0315-8306218",
  address = "Rustam, Mardan, Khyber Pakhtunkhwa",
  timings = "Mon \u2013 Sat, 9:00 AM \u2013 6:00 PM",
}: FooterProps) {
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const pathname = usePathname() || "";
  // Staff / logged-in pages get ONLY the developer credit, never the big
  // public footer (Clinic Links, Departments, Message Reception form).
  const STAFF_PATHS = [
    "/staff-login",
    "/dashboard",
    "/reception",
    "/doctor",
    "/lab",
    "/lab-report",
    "/billing",
    "/pharmacy",
    "/admin",
    "/setup",
    "/direct",
  ];
  const isStaffPage =
    pathname.includes("login") ||
    STAFF_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));

  const developerBar = (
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
  );

  if (isStaffPage) {
    return <footer className="bg-amc-navy text-white no-print mt-auto">{developerBar}</footer>;
  }

  return (
    <footer className="bg-amc-navy text-white no-print mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-10 grid md:grid-cols-2 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-3">
          <p className="font-display text-xl font-bold text-white">Absar Medical Clinic (AMC)</p>
          <p className="text-sm text-white/80 leading-relaxed">
            General medicine, child care, heart care, women&apos;s health, laboratory testing, and pharmacy in Rustam, Mardan.
          </p>
          <div className="space-y-1 text-sm text-white/85 pt-1">
            <p>Address: {address}</p>
            <p>
              Phone:{" "}
              <a href={telHref} className="font-semibold text-emerald-300 hover:underline">
                {phone}
              </a>
            </p>
            <p>Hours: {timings} (Sun Closed)</p>
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white mb-3">Clinic Links</h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link href="/" className="hover:text-emerald-300 transition">Home</Link></li>
            <li><Link href="/#about" className="hover:text-emerald-300 transition">About</Link></li>
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">Departments</Link></li>
            <li><Link href="/#patient-info" className="hover:text-emerald-300 transition">Visit Guide</Link></li>
            <li><Link href="/#why-amc" className="hover:text-emerald-300 transition">Fees</Link></li>
            <li><Link href="/appointments" className="hover:text-emerald-300 transition">Book Appointment</Link></li>
            <li><Link href="/staff-login" className="hover:text-emerald-300 transition">Staff Login</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white mb-3">Departments</h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">General Medicine</Link></li>
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">Pediatrics</Link></li>
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">Cardiology</Link></li>
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">Gynecology</Link></li>
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">Laboratory</Link></li>
            <li><Link href="/#departments" className="hover:text-emerald-300 transition">Pharmacy</Link></li>
          </ul>
        </div>

        <div id="contact" className="lg:col-span-4 scroll-mt-24">
          <h3 className="text-sm font-bold text-white mb-3">Message Reception</h3>
          <ContactForm />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
          <span>&copy; {new Date().getFullYear()} Absar Medical Clinic &middot; Rustam, Mardan</span>
          <span>Reception &middot; Doctor &middot; Laboratory &middot; Billing &middot; Pharmacy</span>
        </div>
      </div>

      {developerBar}
    </footer>
  );
}
