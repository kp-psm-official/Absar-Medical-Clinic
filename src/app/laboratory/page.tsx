import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Diagnostic Laboratory",
  description:
    "Diagnostic blood, urine, hormone, liver, kidney, and cardiac tests available at Absar Medical Clinic Laboratory in Rustam, Mardan.",
};

export default async function LaboratoryInfoPage({
  searchParams,
}: {
  searchParams: { q?: string; cat?: string };
}) {
  const q = (searchParams.q || "").trim();
  const cat = (searchParams.cat || "All").trim();

  const [allTests, settings] = await Promise.all([
    prisma.labTest.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
      include: { _count: { select: { parameters: true } } },
    }),
    prisma.clinicSetting.findMany(),
  ]);

  const phone = settings.find((s) => s.key === "clinicPhone")?.value || "0312-1234567";
  const categories = ["All", ...Array.from(new Set(allTests.map((t) => t.category)))];

  const filtered = allTests.filter((t) => {
    const matchCat = cat === "All" || t.category === cat;
    const matchQ = !q || t.name.toLowerCase().includes(q.toLowerCase()) || t.category.toLowerCase().includes(q.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-8 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          Diagnostic Laboratory
        </h1>
        <p className="text-slate-600 text-base">
          {allTests.length} diagnostic tests available on-site with Pakistani-standard parameter panels and printed A4 reports. Both doctor-ordered and direct walk-in tests are welcome.
        </p>
      </div>

      {/* Preparation & Walk-in Guidance */}
      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <h2 className="font-bold text-amc-navy">Fasting Tests</h2>
          <p className="text-sm text-slate-600">
            For Fasting Blood Sugar or Lipid Profile, avoid food, tea, and milk for 8&ndash;12 hours before sampling. Plain water is allowed.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <h2 className="font-bold text-amc-navy">Walk-In Testing</h2>
          <p className="text-sm text-slate-600">
            No doctor slip is required for routine tests. Give your name and phone number at the Laboratory counter during OPD hours.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <h2 className="font-bold text-amc-navy">Laboratory Inquiries</h2>
          <p className="text-sm text-slate-600">
            Mon &ndash; Sat, 9:00 AM &ndash; 6:00 PM. Call Reception at{" "}
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-amc-green hover:underline">
              {phone}
            </a>.
          </p>
        </div>
      </div>

      {/* Live Catalogue Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-amc-navy">
            Available Tests ({filtered.length})
          </h2>
          <form className="flex flex-wrap gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search test name (e.g. CBC, LFT, HbA1c)..."
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm min-w-[220px]"
            />
            <select name="cat" defaultValue={cat} className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button className="bg-amc-navy text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-amc-dark transition">
              Filter
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Test Name</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Parameters</th>
                <th className="py-2.5 text-right">Price (PKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-4 font-semibold text-amc-navy">{t.name}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{t.category}</td>
                  <td className="py-2.5 pr-4 text-slate-500">
                    {t._count.parameters > 1 ? `${t._count.parameters} parameters` : t.normalRange || "Standard"}
                  </td>
                  <td className="py-2.5 text-right font-bold text-amc-green">{pkr(t.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-sm text-slate-500 py-4">No tests matched your search.</p>
          )}
        </div>
      </div>
    </div>
  );
}
