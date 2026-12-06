"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ContactForm from "@/components/ContactForm";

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

export default function SiteFooter({
  phone = "0315-8306218",
  address = "Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan",
  timings = "9:00 AM \u2013 6:00 PM, Monday to Saturday",
}: {
  phone?: string;
  address?: string;
  timings?: string;
}) {
  const pathname = usePathname() || "";
  const isStaffOrLoginPage =
    pathname.includes("login") ||
    STAFF_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;

  const developerBar = (
    <div className="border-t border-white/10 bg-black/15">
      <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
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

  // Login and internal staff pages get ONLY the developer credit bar.
  if (isStaffOrLoginPage) {
    return <footer className="bg-amc-navy text-white no-print mt-auto">{developerBar}</footer>;
  }

  return (
    <footer className="bg-amc-navy text-white no-print mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-2 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-3">
          <p className="font-display text-xl font-bold text-white">Absar Medical Clinic (AMC)</p>
          <p className="text-xs font-bold tracking-wider uppercase text-emerald-300">
            Your Health, Our Priority.
          </p>
          <p className="text-sm text-white/80 leading-relaxed">
            Founded by Dr. Syed Absaar Ali and inaugurated on 18 October 2026 to provide accessible medical consultations, laboratory testing, and pharmacy services closer to home in Rustam.
          </p>
          <div className="space-y-1 text-sm text-white/85 pt-1">
            <p>{address}</p>
            <p>
              Phone:{" "}
              <a href={telHref} className="font-semibold text-emerald-300 hover:underline">
                {phone}
              </a>
            </p>
            <p>Hours: {timings}</p>
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white mb-3">Clinic Pages</h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link href="/" className="hover:text-emerald-300 transition">Home</Link></li>
            <li><Link href="/about" className="hover:text-emerald-300 transition">About Us</Link></li>
            <li><Link href="/doctors" className="hover:text-emerald-300 transition">Doctor Profile</Link></li>
            <li><Link href="/departments" className="hover:text-emerald-300 transition">Departments</Link></li>
            <li><Link href="/fees" className="hover:text-emerald-300 transition">Consultation Fees</Link></li>
            <li><Link href="/patient-info" className="hover:text-emerald-300 transition">Patient Information</Link></li>
            <li><Link href="/contact" className="hover:text-emerald-300 transition">Contact Us</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white mb-3">Services &amp; Portals</h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link href="/appointments" className="hover:text-emerald-300 transition">Book Appointment</Link></li>
            <li><Link href="/laboratory" className="hover:text-emerald-300 transition">Laboratory</Link></li>
            <li><Link href="/pharmacy-info" className="hover:text-emerald-300 transition">Pharmacy</Link></li>
            <li><Link href="/departments#gynecology" className="hover:text-emerald-300 transition">Gynecology (Coming Soon)</Link></li>
            <li><Link href="/staff-login" className="hover:text-emerald-300 transition">Staff Login</Link></li>
          </ul>
        </div>

        <div id="contact" className="lg:col-span-4 scroll-mt-24">
          <h3 className="text-sm font-bold text-white mb-3">Message Reception</h3>
          <ContactForm phone={phone} />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
          <span>&copy; {new Date().getFullYear()} Absar Medical Clinic (AMC) &middot; Shereen Khan Chowk, Rustam, Mardan</span>
          <span>Reception &middot; Doctor &middot; Laboratory &middot; Billing &middot; Pharmacy</span>
        </div>
      </div>

      {developerBar}
    </footer>
  );
}
