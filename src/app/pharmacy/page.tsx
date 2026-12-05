import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { dispenseMedicines, updateMedicineStock, directPharmacySale } from "@/lib/actions";
import { pkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PharmacyPage() {
  const visits = await prisma.visit.findMany({
    where: { status: "PHARMACY" },
    orderBy: { createdAt: "asc" },
    include: { patient: true, doctor: true, prescriptions: { include: { medicine: true } }, bill: true },
  });
  const medicines = await prisma.medicine.findMany({ orderBy: { brandName: "asc" } });
  const low = medicines.filter((m) => m.stock <= m.lowStockAt);
  const direct = await prisma.directSale.findMany({ where: { kind: "PHARMACY" }, orderBy: { createdAt: "desc" }, take: 10, include: { patient: true } });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Pharmacy</h1>
      <p className="text-sm text-slate-600">Dispense only after payment at Reception. Dispensing deducts stock automatically. Low-stock medicines are shown in red. You can also sell medicines directly, without a doctor — see below.</p>

      {/* Direct pharmacy sale, no doctor */}
      <form action={directPharmacySale} className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold">Direct pharmacy sale — no doctor needed</h2>
        <p className="text-sm text-slate-600">Enter the patient&apos;s initial data, pick medicines (whole box or loose tablets), and print the pharmacy receipt. This is added to the patient&apos;s record with date and time, and shows to all staff.</p>
        <div className="grid md:grid-cols-3 gap-2">
          <input name="name" required placeholder="Patient name *" className="border rounded p-2" />
          <input name="fatherName" placeholder="Father name" className="border rounded p-2" />
          <input name="cnic" placeholder="CNIC" className="border rounded p-2" />
          <input name="phone" required placeholder="Phone *" className="border rounded p-2" />
          <input name="age" type="number" placeholder="Age" className="border rounded p-2" />
          <select name="gender" className="border rounded p-2"><option>Male</option><option>Female</option><option>Other</option></select>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <select name={`medicineId${i}`} className="md:col-span-2 border rounded p-2">
              <option value="">No medicine {i}</option>
              {medicines.map((m) => (<option key={m.id} value={m.id}>{m.brandName} - {m.generic} {m.strength} - {pkr(m.price)} / {m.packSize} (stock {m.stock})</option>))}
            </select>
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
        <h2 className="font-bold mb-2">Patients waiting for medicines ({visits.length})</h2>
        {visits.length === 0 && <p className="text-sm text-slate-500">No patients waiting at Pharmacy. Pay a bill in Billing first.</p>}
        {visits.map((v) => (
          <form key={v.id} action={dispenseMedicines} className="border-b py-3">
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
        <h2 className="font-bold mb-2">Medicine catalogue ({medicines.length}) - {low.length} low stock</h2>
        <p className="text-xs text-slate-500 mb-2">Curated common Pakistan medicines, prices Dec 2026 per pack as listed — check the MRP on the pack. Admin can add, remove or edit any medicine or price in Admin. Formula = generic composition.</p>
        <table className="w-full text-sm">
          <thead><tr className="text-left border-b"><th className="py-1">Brand</th><th>Formula (Generic)</th><th>Strength</th><th>Price / pack</th><th>Stock</th><th>Update stock</th></tr></thead>
          <tbody>
            {medicines.map((m) => (
              <tr key={m.id} className={`border-b ${m.stock <= m.lowStockAt ? "bg-red-50" : ""}`}>
                <td className="py-1 font-semibold">{m.brandName}<br /><span className="text-slate-500 font-normal">{m.category} &middot; {m.dosageForm} &middot; {m.manufacturer} &middot; {m.packSize}</span></td>
                <td>{m.generic}</td>
                <td>{m.strength}</td>
                <td>{pkr(m.price)}</td>
                <td className="font-bold">{m.stock}</td>
                <td><form action={updateMedicineStock} className="flex gap-1"><input type="hidden" name="id" value={m.id} /><input name="stock" type="number" defaultValue={m.stock} className="w-20 border rounded p-1" /><button className="text-amc-dark font-bold">Save</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
