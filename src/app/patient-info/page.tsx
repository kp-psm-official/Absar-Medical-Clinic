import type { Metadata } from "next";
import Link from "next/link";
import HealthGuides from "@/components/HealthGuides";

export const metadata: Metadata = {
  title: "Patient Information Center",
  description:
    "Appointment guidance, lab preparation instructions, pharmacy information, patient rights, privacy policy, and FAQs at Absar Medical Clinic.",
};

export default function PatientInfoPage() {
  return (
    <div className="space-y-10 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          Patient Information Center
        </h1>
        <p className="text-slate-600 text-base">
          Guidance for preparing for your visit, understanding laboratory tests and pharmacy dispensing, and knowing your rights as a patient.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-bold text-amc-navy">Appointment &amp; Visit Guidance</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
            <li>Book online at <Link href="/appointments" className="text-amc-green font-semibold underline">/appointments</Link> or visit Reception during OPD hours (Mon&ndash;Sat, 9:00 AM&ndash;6:00 PM).</li>
            <li>Arrive 10 minutes before your slot and bring your CNIC and any previous prescriptions or test reports.</li>
            <li>Every completed visit generates one itemized A4 receipt with a verification QR code.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-bold text-amc-navy">Laboratory &amp; Pharmacy Guidance</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
            <li>Fasting blood sugar and lipid tests require 8&ndash;12 hours without food, tea, or milk (plain water is fine).</li>
            <li>Direct walk-in laboratory testing and pharmacy purchases are available without a prior doctor visit.</li>
            <li>All medicines follow DRAP MRP pricing and can be purchased as full boxes or exact prescribed tablet counts.</li>
          </ul>
        </section>
      </div>

      <section className="space-y-4 max-w-4xl">
        <h2 className="font-display text-2xl font-bold text-amc-navy">Frequently Asked Questions &amp; Health Notes</h2>
        <HealthGuides />
      </section>

      <div className="grid md:grid-cols-3 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h2 className="font-bold text-lg text-amc-navy">Patient Rights &amp; Responsibilities</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every patient has the right to respectful treatment, clear explanations of diagnosis and fees, privacy of clinical records, and an itemized receipt. Patients are asked to share accurate symptom and medication histories and treat clinic staff with courtesy.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h2 className="font-bold text-lg text-amc-navy">Privacy Policy</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Patient registration details, clinical notes, laboratory results, and prescriptions are stored in the clinic&apos;s access-controlled database and accessible only to authorized signed-in AMC staff. Patient medical records are never published publicly.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h2 className="font-bold text-lg text-amc-navy">Terms of Service</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Online booking reserves an outpatient consultation slot; emergency stabilization takes clinical priority. Medical guidance provided on this website is general patient information and does not replace an in-person clinical examination by a qualified physician.
          </p>
        </section>
      </div>
    </div>
  );
}
