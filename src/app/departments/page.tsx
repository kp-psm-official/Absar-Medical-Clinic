import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Departments",
  description:
    "Clinical departments at Absar Medical Clinic in Rustam, Mardan: General Medicine, Pediatrics, Cardiology, Laboratory, Pharmacy, and Gynecology (Coming Soon).",
};

export default async function DepartmentsPage() {
  const [testCount, medCount, gynSetting] = await Promise.all([
    prisma.labTest.count(),
    prisma.medicine.count(),
    prisma.clinicSetting.findUnique({ where: { key: "gynecologyActive" } }),
  ]);

  const gynActive = gynSetting?.value === "1";

  const departments = [
    {
      id: "general-medicine",
      name: "General Medicine",
      operational: true,
      description:
        "Comprehensive outpatient assessment and follow-up for fever, respiratory infections, diabetes, hypertension, gastrointestinal complaints, and general adult healthcare.",
      ctaHref: "/appointments",
      ctaLabel: "Book Consultation",
    },
    {
      id: "pediatrics",
      name: "Pediatrics",
      operational: true,
      description:
        "Medical care for newborns, infants, and children—covering childhood fevers, respiratory symptoms, nutritional guidance, growth checks, and vaccination counseling.",
      ctaHref: "/appointments",
      ctaLabel: "Book Pediatric Visit",
    },
    {
      id: "cardiology",
      name: "Cardiology",
      operational: true,
      description:
        "Cardiovascular assessment for hypertension, chest discomfort, palpitations, ECG interpretation, and ongoing cardiac risk management.",
      ctaHref: "/appointments",
      ctaLabel: "Book Cardiac Checkup",
    },
    {
      id: "gynecology",
      name: "Gynecology",
      operational: gynActive,
      comingSoon: !gynActive,
      description:
        "Absar Medical Clinic is preparing to introduce dedicated gynecology services to support women's healthcare needs in Tehsil Rustam and surrounding communities.",
      ctaHref: gynActive ? "/appointments" : "",
      ctaLabel: gynActive ? "Book Gynecology Visit" : "",
    },
    {
      id: "laboratory",
      name: "Laboratory",
      operational: true,
      description: `On-site diagnostic testing across ${testCount} standardized blood, urine, hormone, liver, kidney, and cardiac tests with Pakistani-standard reference ranges printed on A4 reports.`,
      ctaHref: "/laboratory",
      ctaLabel: "View Lab Catalogue",
    },
    {
      id: "pharmacy",
      name: "Pharmacy",
      operational: true,
      description: `In-house dispensing of ${medCount.toLocaleString()} catalogue medicines priced against official DRAP MRP rates, available by whole pack or exact tablet count.`,
      ctaHref: "/pharmacy-info",
      ctaLabel: "Pharmacy Information",
    },
  ];

  return (
    <div className="space-y-8 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          Clinical Departments
        </h1>
        <p className="text-slate-600 text-base">
          Current operational status of every medical, diagnostic, and pharmacy department at Absar Medical Clinic.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {departments.map((dep) => (
          <section
            key={dep.id}
            id={dep.id}
            className={`rounded-xl border p-6 flex flex-col justify-between scroll-mt-24 ${
              dep.comingSoon
                ? "border-amber-300 bg-amber-50/40"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold text-amc-navy">{dep.name}</h2>
                {dep.comingSoon ? (
                  <span className="text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    COMING SOON
                  </span>
                ) : (
                  <span className="text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amc-light text-amc-green">
                    Operational
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{dep.description}</p>
            </div>

            <div className="pt-4 mt-5 border-t border-slate-200/70">
              {dep.comingSoon ? (
                <p className="text-xs font-semibold text-amber-900">
                  Online bookings are closed until our Gynecology specialist officially joins. Authorized administrators can activate this department from the Admin Portal.
                </p>
              ) : (
                <Link href={dep.ctaHref} className="text-sm font-bold text-amc-green hover:underline">
                  {dep.ctaLabel} &rarr;
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
