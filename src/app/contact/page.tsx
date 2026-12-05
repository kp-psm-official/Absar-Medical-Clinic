import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ContactForm from "@/components/ContactForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Absar Medical Clinic at Shereen Khan Chowk, Rustam, District Mardan. View verified phone number, operating hours, and send a message to Reception.",
};

export default async function ContactPage() {
  const settings = await prisma.clinicSetting.findMany();
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;

  const phone = get("clinicPhone", "0315-8306278");
  const address = get("clinicAddress", "Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan");
  const timings = get("clinicTimings", "9:00 AM – 6:00 PM, Monday to Saturday");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Shereen Khan Chowk, Rustam, Mardan, Pakistan")}`;

  return (
    <div className="space-y-8 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          Contact Absar Medical Clinic
        </h1>
        <p className="text-slate-600 text-base">
          Reach our Reception desk for appointments, laboratory hours, or general clinic inquiries.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-2xl font-bold text-amc-navy">Clinic Details</h2>
          <dl className="divide-y divide-slate-200 text-sm">
            <div className="py-3">
              <dt className="font-semibold text-slate-500">Official Clinic Name</dt>
              <dd className="font-bold text-amc-navy mt-0.5">Absar Medical Clinic (AMC)</dd>
            </div>
            <div className="py-3">
              <dt className="font-semibold text-slate-500">Address</dt>
              <dd className="font-semibold text-amc-navy mt-0.5">{address}</dd>
            </div>
            <div className="py-3">
              <dt className="font-semibold text-slate-500">Verified Clinic Phone</dt>
              <dd className="font-bold mt-0.5">
                <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="text-amc-green hover:underline">
                  {phone}
                </a>
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-semibold text-slate-500">Operating Hours</dt>
              <dd className="font-semibold text-amc-navy mt-0.5">{timings} (Sunday Closed)</dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-amc-navy text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition"
            >
              Open Location in Google Maps &rarr;
            </a>
            <Link
              href="/appointments"
              className="bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition"
            >
              Book Appointment
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 bg-amc-navy text-white rounded-xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold">Send a Message</h2>
          <p className="text-sm text-white/80">
            Note: Automated email/SMS delivery is not connected on this form; for urgent medical inquiries or same-day appointments, please call {phone} directly.
          </p>
          <ContactForm phone={phone} />
        </div>
      </div>
    </div>
  );
}
