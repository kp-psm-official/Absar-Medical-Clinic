import { prisma } from "@/lib/prisma";
import { dispenseMedicines, updateMedicineStock } from "@/lib/actions";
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
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Pharmacy</h1>
      <p className="text-sm text-slate-600">Dispense only after payment at Reception. Dispensing deducts stock automatically. Low-stock medicines are shown in red.</p>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Patients waiting for medicines ({visits.length})</h2>
        {visits.length === 0 && <p className="text-sm text-slate-500">No patients waiting at Pharmacy. Pay a bill in Billing first.</p>}
        {visits.map((v) => (
          <form key={v.id} action={dispenseMedicines} className="border-b py-3">
            <input type="hidden" name="visitId" value={v.id} />
            <div className="font-bold">{v.patient.name} - {v.doctor.name} &middot; Bill: {v.bill ? pkr(v.bill.total) + " - " + (v.bill.paid ? "Paid" : "Unpaid") : "No bill"}</div>
            <ul className="text-sm my-1">
              {v.prescriptions.length === 0 && <li>No medicines prescribed.</li>}
              {v.prescriptions.map((p) => (
                <li key={p.id}>{p.medicine.brandName} ({p.medicine.generic} {p.medicine.strength}) x {p.qty} - {pkr(p.price * p.qty)} - stock now {p.medicine.stock}</li>
              ))}
            </ul>
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Dispense medicines - complete visit</button>
          </form>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow">
        <h2 className="font-bold mb-2">Medicine catalogue ({medicines.length}) - {low.length} low stock</h2>
        <p className="text-xs text-slate-500 mb-2">SAMPLE prices in the seed data - edit them in Setup to match your real Pakistan price list. Formula = generic composition.</p>
        <table className="w-full text-sm">
          <thead><tr className="text-left border-b"><th className="py-1">Brand</th><th>Formula (Generic)</th><th>Strength</th><th>Price</th><th>Stock</th><th>Update stock</th></tr></thead>
          <tbody>
            {medicines.map((m) => (
              <tr key={m.id} className={`border-b ${m.stock <= m.lowStockAt ? "bg-red-50" : ""}`}>
                <td className="py-1 font-semibold">{m.brandName}<br /><span className="text-slate-500 font-normal">{m.category} &middot; {m.dosageForm} &middot; {m.manufacturer}</span></td>
                <td>{m.generic}</td>
                <td>{m.strength}</td>
                <td>{pkr(m.price)}</td>
                <td className="font-bold">{m.stock}</td>
                <td>
                  <form action={updateMedicineStock} className="flex gap-1">
                    <input type="hidden" name="id" value={m.id} />
                    <input name="stock" type="number" defaultValue={m.stock} className="w-20 border rounded p-1" />
                    <button className="text-amc-dark font-bold">Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
