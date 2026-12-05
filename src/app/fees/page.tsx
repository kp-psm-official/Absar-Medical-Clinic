import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { getDepartmentStatus, getDepartmentStatuses, isBookable } from "@/lib/departments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Consultation Fees & Concessions",
  description:
    "Transparent registration, doctor consultation, laboratory, and pharmacy fee policy at Absar Medical Clinic, plus special concessions for deserving patients.",
};

export default async function FeesPage() {
  const [doctors, settings] = await Promise.all([
    prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.clinicSetting.findMany(),
  ]);

  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const regFee = get("registrationFee", "200");
  const statuses = getDepartmentStatuses(settings);
  const activeDoctors = doctors.filter((d) => isBookable(getDepartmentStatus(d.department, statuses)));

  return (
    <div className="space-y-8 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          Consultation Fees &amp; Concessions
        </h1>
        <p className="text-slate-600 text-base">
          Every fee is disclosed upfront before payment and itemized on your printed QR-verified A4 clinic receipt.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-xl font-bold text-amc-navy">Standard Clinic Charges</h2>
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-4 font-semibold text-amc-navy">Clinic Registration Fee</td>
                  <td className="p-4 text-right font-bold text-amc-green">Rs {regFee}</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="p-4 font-semibold text-amc-navy">Laboratory Tests</td>
                  <td className="p-4 text-right text-slate-700">
                    Fixed PKR rate per test (<Link href="/laboratory" className="text-amc-green font-semibold underline">view list</Link>)
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-amc-navy">Pharmacy Medicines</td>
                  <td className="p-4 text-right text-slate-700">Official DRAP MRP printed prices</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="p-4 font-semibold text-amc-navy">Accepted Payment Methods</td>
                  <td className="p-4 text-right text-slate-700">Cash, JazzCash, EasyPaisa, Card</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-xl font-bold text-amc-navy">Doctor Consultation Fees</h2>
            </div>
            {activeDoctors.length === 0 ? (
              <p className="p-5 text-sm text-slate-600">
                Active doctor consultation fees are set by Clinic Admin and shown during booking or at Reception.
              </p>
            ) : (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-200">
                  {activeDoctors.map((d) => (
                    <tr key={d.id}>
                      <td className="p-4">
                        <div className="font-semibold text-amc-navy">{d.name}</div>
                        <div className="text-xs text-slate-500">{d.department}</div>
                      </td>
                      <td className="p-4 text-right font-bold text-amc-green">{pkr(d.fee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5 bg-amc-light border border-emerald-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-amc-navy">
            Community Concessions &amp; Special Discounts
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            Absar Medical Clinic offers special fee concessions on consultations, laboratory tests, and medicines for:
          </p>
          <ul className="space-y-2 text-sm font-semibold text-amc-navy">
            <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2">Widows</li>
            <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2">Senior-Aged Citizens</li>
            <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2">Orphans</li>
            <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2">Students of Madrassas</li>
            <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2">Poor &amp; Deserving Patients</li>
          </ul>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            Concession amounts are advised by the attending physician and applied directly by Reception on your official A4 receipt.
          </p>
          <Link
            href="/appointments"
            className="block w-full text-center bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition"
          >
            Book an Appointment
          </Link>
        </aside>
      </div>
    </div>
  );
}
