import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "In-House Pharmacy",
  description:
    "Genuine medicines at official DRAP MRP prices, dispensed by whole pack or exact tablet count at Absar Medical Clinic Pharmacy in Rustam, Mardan.",
};

export default async function PharmacyInfoPage() {
  const [totalMeds, categories, settings] = await Promise.all([
    prisma.medicine.count(),
    prisma.medicine.groupBy({
      by: ["category"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 12,
    }),
    prisma.clinicSetting.findMany(),
  ]);

  const phone = settings.find((s) => s.key === "clinicPhone")?.value || "0315-8306278";
  const address = settings.find((s) => s.key === "clinicAddress")?.value || "Shereen Khan Chowk, Rustam, District Mardan";

  return (
    <div className="space-y-8 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          In-House Pharmacy
        </h1>
        <p className="text-slate-600 text-base">
          Connected directly to our physician prescriptions and open for walk-in counter dispensing during clinic hours.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <div className="font-display text-2xl font-bold text-amc-navy">{totalMeds.toLocaleString()}</div>
          <h2 className="font-bold text-sm text-amc-green uppercase tracking-wide">Catalogued Packs</h2>
          <p className="text-sm text-slate-600">
            Includes official DRAP-listed Pakistan medicine prices (MedInfoBase snapshot) alongside our curated clinic list.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <h2 className="font-bold text-lg text-amc-navy">Box or Loose-Tablet Dispensing</h2>
          <p className="text-sm text-slate-600">
            Patients can purchase a complete pack or only the exact number of tablets prescribed by the doctor—priced proportionally.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <h2 className="font-bold text-lg text-amc-navy">Direct Counter Service</h2>
          <p className="text-sm text-slate-600">
            Walk in during OPD hours ({address}) for verified over-the-counter medicines or refills with a printed receipt. Call{" "}
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-amc-green hover:underline">
              {phone}
            </a>.
          </p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-amc-navy">Medicine Categories Supported</h2>
        <p className="text-sm text-slate-600">
          For patient safety and privacy, internal stock levels and private patient prescriptions are restricted to authorized pharmacy staff. Common therapeutic categories available through the clinic include:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-sm">
          {categories.map((c) => (
            <div key={c.category} className="bg-amc-surface border border-slate-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="font-semibold text-amc-navy">{c.category}</span>
              <span className="text-xs text-slate-500">{c._count.id.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
