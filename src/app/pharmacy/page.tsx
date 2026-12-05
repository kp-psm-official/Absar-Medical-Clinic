import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { pkr } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import MedicinePicker from "@/components/MedicinePicker";
import HmsNav from "@/components/HmsNav";

export const dynamic = "force-dynamic";

// Pharmacy. The catalogue holds 20,000+ DRAP-priced packs, so it is
// shown 50 at a time with search — never loaded in full. All imported
// medicines start at stock 0; Admin updates quantities in the Admin
// portal (or here, per medicine).
export default async function PharmacyPage({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  const q = (searchParams.q || "").trim();
  const page = Math.max(1, parseInt(searchParams.page || "1", 10) || 1);
  const perPage = 50;
  const where: Prisma.MedicineWhereInput = q
    ? { OR: [{ brandName: { contains: q, mode: "insensitive" } }, { generic: { contains: q, mode: "insensitive" } }, { manufacturer: { contains: q, mode: "insensitive" } }] }
    : {};
  const visits = await prisma.visit.findMany({
    where: { status: "PHARMACY" },
    orderBy: { createdAt: "asc" },
    include: { patient: true, doctor: true, prescriptions: { include: { medicine: true } }, bill: true },
  });
  const [totalMeds, lowCount, filteredMeds, medicines] = await Promise.all([
    prisma.medicine.count(),
    prisma.medicine.count({ where: { stock: { lte: 10 } } }),
    prisma.medicine.count({ where }),
    prisma.medicine.findMany({ where, orderBy: { brandName: "asc" }, skip: (page - 1) * perPage, take: perPage }),
  ]);
  const pages = Math.max(1, Math.ceil(filteredMeds / perPage));
  const direct = await prisma.directSale.findMany({ where: { kind: "PHARMACY" }, orderBy: { createdAt: "desc" }, take: 10, include: { patient: true } });
  const pageLink = (p: number) => `/pharmacy?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <div className="space-y-4">
      <HmsNav role={session.role} />
      <h1 className="text-2xl font-extrabold text-amc-navy">Pharmacy</h1>
      <p className="text-sm text-slate-600">Please dispense medicines only after the patient has paid at Reception. Dispensing reduces the stock automatically. Medicines low in stock are shown in red. You can also sell medicines directly, without a doctor. See below.</p>

      {/* Direct pharmacy sale, no doctor */}
      <form action="/api/pharmacy/direct-sale" method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold">Direct pharmacy sale — no doctor needed</h2>
        <p className="text-sm text-slate-600">Enter the patient&apos;s details, choose the medicines (a whole box or loose tablets), and print the pharmacy receipt. The sale is added to the patient&apos;s record with the date and time, and every member of staff can see it.</p>
        <div className="grid md:grid-cols-3 gap-2">
          <input name="name" required placeholder="Patient name *" className="border rounded p-2" />
          <input name="fatherName" placeholder="Father name" className="border rounded p-2" />
          <input name="cnic" placeholder="CNIC" className="border rounded p-2" />
          <input name="phone" required placeholder="Phone *" className="border rounded p-2" />
          <input name="age" type="number" placeholder="Age" className="border rounded p-2" />
          <select name="gender" className="border rounded p-2"><option>Male</option><option>Female</option><option>Other</option></select>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-2 items-start">
            <div className="md:col-span-2">
              <MedicinePicker name={`medicineId${i}`} placeholder={`Medicine ${i} — type name or formula…`} />
            </div>
            <select name={`unit${i}`} className="border rounded p-2"><option value="TABLET">Tablets</option><option value="BOX">Whole box / pack</option></select>
            <input name={`qty${i}`} type="number" defaultValue={1} min={1} className="border rounded p-2" />
          </div>
        ))}
        <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Sell &amp; print pharmacy receipt</button>
      </form>

      {direct.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow">
          <h2 className="font-bold mb-2">Direct pharmacy sales (no doctor)</h2>
          <ul className="text-sm space-y-1">
            {direct.map((s) => (<li key={s.id} className="flex justify-between border-b py-1"><span>{s.patient.name} — {s.createdAt.toLocaleString()} — {pkr(s.total)}</span><Link href={`/direct/${s.id}`} className="text-amc-dark font-bold underline">Print receipt</Link></li>))}
          </ul>
        </div>
      )}

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Patients waiting for their medicines ({visits.length})</h2>
        {visits.length === 0 && <p className="text-sm text-slate-500">No patients are waiting at the Pharmacy. A bill must be paid at Billing first.</p>}
        {visits.map((v) => (
          <form key={v.id} action="/api/pharmacy/dispense" method="post" className="border-b py-3">
            <input type="hidden" name="visitId" value={v.id} />
            <div className="font-bold">{v.patient.name} - {v.doctor.name} &middot; Bill: {v.bill ? pkr(v.bill.total) + " - " + (v.bill.paid ? "Paid" : "Unpaid") : "No bill"}</div>
            <ul className="text-sm my-1">
              {v.prescriptions.length === 0 && <li>No medicines prescribed.</li>}
              {v.prescriptions.map((p) => (<li key={p.id}>{p.medicine.brandName} ({p.medicine.generic} {p.medicine.strength}) x {p.qty} {p.unit === "BOX" ? "box" : "tablets"} - {pkr(p.price * p.qty)} - stock now {p.medicine.stock}</li>))}
            </ul>
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Dispense medicines - complete visit</button>
          </form>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Medicine catalogue ({totalMeds.toLocaleString()}) - {lowCount.toLocaleString()} low stock</h2>
        <p className="text-xs text-slate-500 mb-2">Pakistan medicines with official DRAP prices (MedInfoBase price observatory, snapshot 5 December 2026, {totalMeds.toLocaleString()} priced packs) plus the AMC curated list. Prices are per pack as listed — please always check the MRP printed on the pack. All imported medicines start at stock 0; the admin updates quantities in Admin. Formula means the generic composition. Source: DRAP via MedInfoBase (medinfobase.com) — free for non-commercial use, with attribution.</p>
        <form className="flex gap-2 mb-3">
          <input name="q" defaultValue={q} placeholder="Search brand, formula or company…" className="flex-1 border rounded p-2" />
          <button className="bg-amc-navy text-white px-4 rounded font-bold">Search</button>
        </form>
        <table className="w-full text-sm">
          <thead><tr className="text-left border-b"><th className="py-1">Brand</th><th>Formula (Generic)</th><th>Strength</th><th>Price / pack</th><th>Stock</th><th>Update stock</th></tr></thead>
          <tbody>
            {medicines.map((m) => (
              <tr key={m.id} className={`border-b ${m.stock <= m.lowStockAt ? "bg-red-50" : ""}`}>
                <td className="py-1 font-semibold">{m.brandName}<br /><span className="text-slate-500 font-normal">{m.category} &middot; {m.dosageForm} &middot; {m.manufacturer} &middot; {m.packSize}{m.drapRegNo ? ` · DRAP ${m.drapRegNo}` : ""}</span></td>
                <td>{m.generic}</td>
                <td>{m.strength}</td>
                <td>{pkr(m.price)}</td>
                <td className="font-bold">{m.stock}</td>
                <td><form action="/api/pharmacy/update-stock" method="post" className="flex gap-1"><input type="hidden" name="id" value={m.id} /><input name="stock" type="number" defaultValue={m.stock} className="w-20 border rounded p-1" /><button className="text-amc-dark font-bold">Save</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
        {medicines.length === 0 && <p className="text-sm text-slate-500 py-2">No medicines found for “{q}”.</p>}
        <div className="flex flex-wrap items-center gap-2 mt-3 text-sm">
          <span className="text-slate-500">Page {page} of {pages}{q ? ` — ${medicines.length} shown for “${q}”` : ""}</span>
          {page > 1 && <a href={pageLink(1)} className="border rounded px-3 py-1 font-bold">First</a>}
          {page > 1 && <a href={pageLink(page - 1)} className="border rounded px-3 py-1 font-bold">Previous</a>}
          {page < pages && <a href={pageLink(page + 1)} className="border rounded px-3 py-1 font-bold">Next</a>}
          {page < pages && <a href={pageLink(pages)} className="border rounded px-3 py-1 font-bold">Last</a>}
        </div>
      </div>
    </div>
  );
}
