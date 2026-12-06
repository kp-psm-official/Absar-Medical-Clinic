import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { b2DisplayUrl } from "@/lib/b2";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover Absar Medical Clinic (AMC), founded by Dr. Syed Absaar Ali at Shereen Khan Chowk, Rustam, District Mardan, and inaugurated on 18 October 2026.",
};

const VALUES = [
  { title: "Compassion", text: "Treating every patient with kindness, dignity, and respect." },
  { title: "Professionalism", text: "Maintaining responsible medical practices and clear clinical documentation." },
  { title: "Accessibility", text: "Supporting access to essential healthcare closer to home in Rustam." },
  { title: "Integrity", text: "Honest consultation fees, DRAP-listed medicine pricing, and transparent receipts." },
  { title: "Community Service", text: "Supporting widows, senior-aged citizens, orphans, Madrassa students, and deserving families." },
];

export default async function AboutPage() {
  const settings = await prisma.clinicSetting.findMany();
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0315-8306218");
  const address = get("clinicAddress", "Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan");
  const timings = get("clinicTimings", "9:00 AM – 6:00 PM, Monday to Saturday");
  const clinicPhoto = b2DisplayUrl(
    get("homepagePhotoUrl", "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80")
  );

  return (
    <div className="space-y-10 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          About Absar Medical Clinic (AMC)
        </h1>
        <p className="text-slate-600 text-base leading-relaxed">
          A community-focused healthcare facility at Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan.
        </p>
      </div>

      <section className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4 text-slate-700 leading-relaxed">
          <h2 className="font-display text-2xl font-bold text-amc-navy">Our Story &amp; Inauguration</h2>
          <p>
            Founded by <strong>Dr. Syed Absaar Ali</strong>, Absar Medical Clinic (AMC) was established with the vision of improving access to dependable medical consultations and essential healthcare services for the residents of Rustam and surrounding communities.
          </p>
          <p>
            The clinic was officially inaugurated on <strong>18 October 2026</strong>. The inauguration ceremony was covered by <strong>Rustam News Network</strong> and included ribbon-cutting, traditional garlanding, and community prayers.
          </p>
          <p>
            AMC brings patient registration, doctor consultation, laboratory testing, itemized billing, and pharmacy dispensing together under one roof so families do not have to travel across town between separate facilities.
          </p>
          <div className="text-sm text-slate-600 pt-1">
            <strong>Address:</strong> {address} &middot; <strong>Hours:</strong> {timings} &middot; <strong>Phone:</strong>{" "}
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-amc-green hover:underline">{phone}</a>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <Image
            src={clinicPhoto}
            alt="Absar Medical Clinic at Shereen Khan Chowk, Rustam"
            width={900}
            height={600}
            className="w-full h-64 object-cover rounded-xl border border-slate-200"
            unoptimized={clinicPhoto.startsWith("/api/photo")}
          />
          <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm space-y-1">
            <p className="font-bold text-amc-navy">Inauguration Milestone</p>
            <p className="text-slate-600">
              18 October 2026 &middot; Shereen Khan Chowk, Rustam, District Mardan &middot; Covered by Rustam News Network
            </p>
          </div>
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold text-amc-navy">Our Mission</h2>
          <p className="text-slate-700 leading-relaxed">
            &ldquo;To provide accessible, responsible, and compassionate healthcare while treating every patient with dignity and respect.&rdquo;
          </p>
        </div>
        <div className="bg-amc-navy text-white rounded-xl p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold">Our Vision</h2>
          <p className="text-white/90 leading-relaxed">
            &ldquo;To contribute to a healthier community by improving access to essential medical services and supporting affordable healthcare.&rdquo;
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-amc-navy">Core Values</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {VALUES.map((v) => (
            <div key={v.title} className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
              <h3 className="font-bold text-lg text-amc-green">{v.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-amc-light border border-emerald-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-amc-navy">Founder &amp; Lead Physician: Dr. Syed Absaar Ali</h2>
          <p className="text-sm text-slate-700">
            General Physician &middot; Former House Physician at MH / CMH Rawalpindi &middot; Best Doctor Award recipient.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link href="/doctors" className="bg-amc-navy text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
            View Doctor Profile
          </Link>
          <Link href="/appointments" className="bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
            Book Appointment
          </Link>
        </div>
      </section>
    </div>
  );
}
