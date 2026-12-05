import { prisma } from "@/lib/prisma";
import { addDoctor, addLabTest, addMedicine } from "@/lib/actions";
import { pkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const doctors = await prisma.doctor.findMany({ orderBy: { name: "asc" } });
  const labTests = await prisma.labTest.findMany({ orderBy: { name: "asc" } });
  const medicines = await prisma.medicine.findMany({ orderBy: { brandName: "asc" } });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-amc-navy">Setup - Admin</h1>
      <p className="text-sm text-slate-600">Add your real doctors, lab tests and medicines here. Start empty in the app is by design - add your own data first, then register patients.</p>

      <div className="grid md:grid-cols-3 gap-4">
        <form action={addDoctor} className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold">Add doctor</h2>
          <input name="name" required placeholder="Doctor name *" className="w-full border rounded p-2" />
          <input name="department" required placeholder="Department *" className="w-full border rounded p-2" />
          <input name="fee" type="number" required placeholder="Consultation fee PKR *" className="w-full border rounded p-2" />
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold w-full">Add doctor</button>
          <ul className="text-sm space-y-1 pt-2">
            {doctors.map((d) => (<li key={d.id} className="border-b py-1">{d.name} - {d.department} - {pkr(d.fee)}</li>))}
          </ul>
        </form>

        <form action={addLabTest} className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold">Add lab test</h2>
          <input name="name" required placeholder="Test name *" className="w-full border rounded p-2" />
          <input name="price" type="number" required placeholder="Price PKR *" className="w-full border rounded p-2" />
          <input name="normalRange" placeholder="Normal range" className="w-full border rounded p-2" />
          <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold w-full">Add lab test</button>
          <ul className="text-sm space-y-1 pt-2">
            {labTests.map((t) => (<li key={t.id} className="border-b py-1">{t.name} - {pkr(t.price)}</li>))}
          </ul>
        </form>

        <form action={addMedicine} className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold">Add medicine</h2>
          <input name="brandName" required placeholder="Brand name *" className="w-full border rounded p-2" />
          <input name="generic" required placeholder="Formula / generic composition *" className="w-full border rounded p-2" />
          <input name="strength" placeholder="Strength e.g. 500mg" className="w-full border rounded p-2" />
          <input name="category" placeholder="Category" className="w-full border rounded p-2" />
          <input name="dosageForm" placeholder="Dosage form e.g. Tablet" className="w-full border rounded p-2" />
          <input name="manufacturer" placeholder="Manufacturer" className="w-full border rounded p-2" />
          <input name="expiry" placeholder="Expiry e.g. 2027-06" className="w-full border rounded p-2" />
          <div className="grid grid-cols-2 gap-2">
            <input name="stock" type="number" defaultValue={0} placeholder="Stock" className="border rounded p-2" />
            <input name="price" type="number" required placeholder="Price PKR *" className="border rounded p-2" />
          </div>
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold w-full">Add medicine</button>
          <p className="text-xs text-slate-500">{medicines.length} medicines in catalogue.</p>
        </form>
      </div>
    </div>
  );
}
