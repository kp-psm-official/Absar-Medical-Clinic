import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEPARTMENTS, getDepartmentStatuses, isBookable } from "@/lib/departments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Departments",
  description:
    "Clinical departments at Absar Medical Clinic in Rustam, Mardan: General Medicine, Pediatrics, Cardiology, Laboratory, Pharmacy, and Gynecology (Coming Soon).",
};

export default async function DepartmentsPage() {
  const [testCount, medCount, settings] = await Promise.all([
    prisma.labTest.count(),
    prisma.medicine.count(),
    prisma.clinicSetting.findMany(),
  ]);

  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const statuses = getDepartmentStatuses(settings);
  const gynDesc = get(
    "departmentGynecologyDescription",
    DEPARTMENTS.find((d) => d.name === "Gynecology")?.description || ""
  );
  const gynSpecialist = get("departmentGynecologySpecialist", "");
  const gynQuals = get("departmentGynecologyQualifications", "");
  const gynFee = get("departmentGynecologyFee", "");
  const gynAvailability = get("departmentGynecologyAvailability", "");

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
        {DEPARTMENTS.map((dep) => {
          const status = statuses[dep.name];
          const isComingSoon = status === "COMING_SOON";
          const isUnavailable = status === "TEMPORARILY_UNAVAILABLE";
          const active = isBookable(status);
          const anchor = dep.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

          const desc =
            dep.name === "Gynecology"
              ? gynDesc
              : dep.name === "Diagnostic Laboratory"
                ? `On-site diagnostic testing across ${testCount} standardized blood, urine, hormone, liver, kidney, and cardiac tests with Pakistani-standard reference ranges printed on A4 reports.`
                : dep.name === "In-House Pharmacy"
                  ? `In-house dispensing of ${medCount.toLocaleString()} catalogue medicines priced against official DRAP MRP rates, available by whole pack or exact tablet count.`
                  : dep.description;

          const ctaHref =
            dep.name === "Diagnostic Laboratory"
              ? "/laboratory"
              : dep.name === "In-House Pharmacy"
                ? "/pharmacy-info"
                : "/appointments";

          const ctaLabel =
            dep.name === "Diagnostic Laboratory"
              ? "View Lab Catalogue"
              : dep.name === "In-House Pharmacy"
                ? "Pharmacy Information"
                : `Book ${dep.name} Visit`;

          return (
            <section
              key={dep.name}
              id={anchor}
              className={`rounded-xl border p-6 flex flex-col justify-between scroll-mt-24 ${
                isComingSoon
                  ? "border-amber-300 bg-amber-50/40"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-amc-navy">{dep.name}</h2>
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full ${
                      isComingSoon
                        ? "bg-amber-100 text-amber-900 border border-amber-300"
                        : isUnavailable
                          ? "bg-slate-200 text-slate-700"
                          : "bg-amc-light text-amc-green"
                    }`}
                  >
                    {isComingSoon ? "COMING SOON" : isUnavailable ? "Temporarily Unavailable" : "Operational"}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{desc}</p>

                {dep.name === "Gynecology" && active && gynSpecialist && (
                  <div className="bg-amc-surface border border-slate-200 rounded-lg p-3 text-xs space-y-1 text-slate-700">
                    <p><strong>Specialist:</strong> {gynSpecialist} {gynQuals ? `(${gynQuals})` : ""}</p>
                    {gynFee && <p><strong>Fee:</strong> Rs {gynFee}</p>}
                    {gynAvailability && <p><strong>Schedule:</strong> {gynAvailability}</p>}
                  </div>
                )}
              </div>

              <div className="pt-4 mt-5 border-t border-slate-200/70">
                {!active ? (
                  <p className="text-xs font-semibold text-amber-900">
                    Online bookings are closed until this department is marked Active by an authorized clinic administrator.
                  </p>
                ) : (
                  <Link href={ctaHref} className="text-sm font-bold text-amc-green hover:underline">
                    {ctaLabel} &rarr;
                  </Link>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
