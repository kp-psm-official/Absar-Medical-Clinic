import { prisma } from "@/lib/prisma";
import { addStaff, updateStaff, deleteStaff, addDoctor, updateDoctor, deleteDoctor, addLabTest, updateLabTest, deleteLabTest, addMedicine, updateMedicine, deleteMedicine, updateSettings } from "@/lib/actions";
import { pkr, STAFF_ROLES } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Admin portal: admin can add / remove / edit ANYTHING — staff, doctors
// (photo, about, fee), lab tests, medicines and prices, and all fees.
export default async function AdminPage() {
  const [staff, doctors, labTests, medicines, settings] = await Promise.all([
    prisma.staff.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] }),
    prisma.doctor.findMany({ orderBy: { name: "asc" } }),
    prisma.labTest.findMany({ orderBy: { category: "asc" } }),
    prisma.medicine.findMany({ orderBy: { brandName: "asc" } }),
    prisma.clinicSetting.findMany(),
  ]);
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-amc-navy">Admin Portal</h1>
      <p className="text-sm text-slate-600">Admin can add, remove or edit anything here: staff, doctors, lab tests, medicines, prices and all fees. Billing and Reception can be given in the same portal — tick “Reception + Billing access” on a staff account, and that staff member can use Reception and Billing.</p>

      {/* Fees */}
      <form action={updateSettings} className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-lg">All fees (managed by Admin)</h2>
        <div className="grid md:grid-cols-4 gap-2">
          <label className="text-sm">Registration fee (PKR)<input name="registrationFee" type="number" defaultValue={get("registrationFee", "200")} className="w-full border rounded p-2" /></label>
          <label className="text-sm">Clinic phone<input name="clinicPhone" defaultValue={get("clinicPhone", "")} className="w-full border rounded p-2" /></label>
          <label className="text-sm">Clinic address<input name="clinicAddress" defaultValue={get("clinicAddress", "")} className="w-full border rounded p-2" /></label>
          <label className="text-sm">Timings<input name="clinicTimings" defaultValue={get("clinicTimings", "")} className="w-full border rounded p-2" /></label>
        </div>
        <p className="text-xs text-slate-500">Consultation fee is set per doctor below. Lab test prices and medicine prices are set on each test / medicine below.</p>
        <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Save fees &amp; clinic details</button>
      </form>

      {/* Staff */}
      <section className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-lg">Staff ({staff.length}) — add / edit / remove</h2>
        <form action={addStaff} className="grid md:grid-cols-3 gap-2 border rounded-lg p-3">
          <input name="name" required placeholder="Staff name *" className="border rounded p-2" />
          <select name="role" className="border rounded p-2">{STAFF_ROLES.map((r) => <option key={r}>{r}</option>)}</select>
          <input name="username" placeholder="Username *" className="border rounded p-2" />
          <input name="password" type="password" required placeholder="Password *" className="border rounded p-2" />
          <input name="department" placeholder="Department" className="border rounded p-2" />
          <input name="phone" placeholder="Phone" className="border rounded p-2" />
          <input name="photoUrl" placeholder="Photo URL (paste an image link)" className="border rounded p-2" />
          <input name="about" placeholder="About this staff member" className="border rounded p-2 md:col-span-2" />
          <label className="text-sm flex items-center gap-2"><input type="checkbox" name="canReceptionBilling" /> Reception + Billing access</label>
          <label className="text-sm flex items-center gap-2"><input type="checkbox" name="showOnHome" /> Show on home page (only with a photo)</label>
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Add staff</button>
        </form>
        {staff.map((s) => (
          <form key={s.id} action={updateStaff} className="grid md:grid-cols-4 gap-2 border-b py-2 text-sm">
            <input type="hidden" name="id" value={s.id} />
            <input name="name" defaultValue={s.name} className="border rounded p-1" />
            <select name="role" defaultValue={s.role} className="border rounded p-1">{STAFF_ROLES.map((r) => <option key={r}>{r}</option>)}</select>
            <input name="username" defaultValue={s.username || ""} placeholder="Username" className="border rounded p-1" />
            <input name="password" type="password" placeholder="New password (blank = keep current)" className="border rounded p-1" />
            <input name="department" defaultValue={s.department} className="border rounded p-1" />
            <input name="photoUrl" defaultValue={s.photoUrl} placeholder="Photo URL" className="border rounded p-1 md:col-span-2" />
            <input name="about" defaultValue={s.about} placeholder="About" className="border rounded p-1 md:col-span-2" />
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="showOnHome" defaultChecked={s.showOnHome} /> Show on home</label>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="canReceptionBilling" defaultChecked={s.canReceptionBilling} /> Reception+Billing</label>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={s.active} value="on" /> Active (uncheck = off)</label>
            <div className="flex gap-2"><button className="text-amc-dark font-bold">Save</button>
              <button formAction={deleteStaff} className="text-red-600 font-bold">Remove</button></div>
          </form>
        ))}
      </section>

      {/* Doctors */}
      <section className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-lg">Doctors ({doctors.length}) — photo, about, fee</h2>
        <form action={addDoctor} className="grid md:grid-cols-3 gap-2 border rounded-lg p-3">
          <input name="name" required placeholder="Doctor name *" className="border rounded p-2" />
          <input name="department" required placeholder="Speciality / Department *" className="border rounded p-2" />
          <input name="fee" type="number" required placeholder="Consultation fee PKR *" className="border rounded p-2" />
          <input name="qualification" placeholder="Qualification e.g. MBBS, FCPS" className="border rounded p-2" />
          <input name="photoUrl" placeholder="Photo URL (paste an image link)" className="border rounded p-2" />
          <input name="about" placeholder="About this doctor" className="border rounded p-2" />
          <label className="text-sm flex items-center gap-2"><input type="checkbox" name="showOnHome" /> Show on home page (only with a photo)</label>
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Add doctor</button>
        </form>
        {doctors.map((d) => (
          <form key={d.id} action={updateDoctor} className="grid md:grid-cols-4 gap-2 border-b py-2 text-sm">
            <input type="hidden" name="id" value={d.id} />
            <input name="name" defaultValue={d.name} className="border rounded p-1" />
            <input name="department" defaultValue={d.department} className="border rounded p-1" />
            <input name="fee" type="number" defaultValue={d.fee} className="border rounded p-1" />
            <input name="qualification" defaultValue={d.qualification} className="border rounded p-1" />
            <input name="photoUrl" defaultValue={d.photoUrl} placeholder="Photo URL" className="border rounded p-1 md:col-span-2" />
            <input name="about" defaultValue={d.about} placeholder="About" className="border rounded p-1 md:col-span-2" />
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="showOnHome" defaultChecked={d.showOnHome} /> Show on home</label>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={d.active} value="on" /> Active</label>
            <div className="flex gap-2"><button className="text-amc-dark font-bold">Save</button>
              <button formAction={deleteDoctor} className="text-red-600 font-bold">Remove</button></div>
          </form>
        ))}
      </section>

      {/* Lab tests */}
      <section className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-lg">Lab tests ({labTests.length}) — add / edit price / remove</h2>
        <form action={addLabTest} className="grid md:grid-cols-4 gap-2 border rounded-lg p-3">
          <input name="name" required placeholder="Test name *" className="border rounded p-2" />
          <input name="category" placeholder="Category e.g. Blood" className="border rounded p-2" />
          <input name="price" type="number" required placeholder="Price PKR *" className="border rounded p-2" />
          <input name="normalRange" placeholder="Normal range" className="border rounded p-2" />
          <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Add test</button>
        </form>
        <div className="max-h-96 overflow-auto">
          {labTests.map((t) => (
            <form key={t.id} action={updateLabTest} className="grid md:grid-cols-5 gap-2 border-b py-1 text-sm">
              <input type="hidden" name="id" value={t.id} />
              <input name="name" defaultValue={t.name} className="border rounded p-1" />
              <input name="category" defaultValue={t.category} className="border rounded p-1" />
              <input name="price" type="number" defaultValue={t.price} className="border rounded p-1" />
              <input name="normalRange" defaultValue={t.normalRange} className="border rounded p-1" />
              <div className="flex gap-2"><button className="text-amc-dark font-bold">Save</button>
                <button formAction={deleteLabTest} className="text-red-600 font-bold">Remove</button></div>
            </form>
          ))}
        </div>
      </section>

      {/* Medicines */}
      <section className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-lg">Medicines ({medicines.length}) — add / edit price / remove</h2>
        <p className="text-xs text-slate-500">Curated common Pakistan medicines, prices Dec 2026, per pack as listed. Check the MRP on the pack. Admin can change any price here.</p>
        <form action={addMedicine} className="grid md:grid-cols-4 gap-2 border rounded-lg p-3">
          <input name="brandName" required placeholder="Brand name *" className="border rounded p-2" />
          <input name="generic" required placeholder="Formula / generic *" className="border rounded p-2" />
          <input name="strength" placeholder="Strength" className="border rounded p-2" />
          <input name="category" placeholder="Category" className="border rounded p-2" />
          <input name="dosageForm" placeholder="Form e.g. Tablet" className="border rounded p-2" />
          <input name="manufacturer" placeholder="Manufacturer" className="border rounded p-2" />
          <input name="packSize" placeholder="Pack size e.g. 10 tablets" className="border rounded p-2" />
          <input name="tabletsPerPack" type="number" defaultValue={10} placeholder="Tablets per pack" className="border rounded p-2" />
          <input name="stock" type="number" defaultValue={0} placeholder="Stock" className="border rounded p-2" />
          <input name="price" type="number" required placeholder="Price PKR (per pack) *" className="border rounded p-2" />
          <input name="expiry" placeholder="Expiry e.g. 2027-06" className="border rounded p-2" />
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Add medicine</button>
        </form>
        <div className="max-h-96 overflow-auto">
          {medicines.map((m) => (
            <form key={m.id} action={updateMedicine} className="grid md:grid-cols-6 gap-2 border-b py-1 text-sm">
              <input type="hidden" name="id" value={m.id} />
              <input name="brandName" defaultValue={m.brandName} className="border rounded p-1" />
              <input name="generic" defaultValue={m.generic} className="border rounded p-1" />
              <input name="strength" defaultValue={m.strength} className="border rounded p-1" />
              <input name="price" type="number" defaultValue={m.price} className="border rounded p-1" />
              <input name="stock" type="number" defaultValue={m.stock} className="border rounded p-1" />
              <input name="category" defaultValue={m.category} className="border rounded p-1 hidden" />
              <input name="dosageForm" defaultValue={m.dosageForm} className="border rounded p-1 hidden" />
              <input name="manufacturer" defaultValue={m.manufacturer} className="border rounded p-1 hidden" />
              <input name="packSize" defaultValue={m.packSize} className="border rounded p-1 hidden" />
              <input name="tabletsPerPack" type="number" defaultValue={m.tabletsPerPack} className="border rounded p-1 hidden" />
              <input name="expiry" defaultValue={m.expiry} className="border rounded p-1 hidden" />
              <div className="flex gap-2"><span className="text-slate-500">{pkr(m.price)} / {m.packSize}</span><button className="text-amc-dark font-bold">Save</button>
                <button formAction={deleteMedicine} className="text-red-600 font-bold">Remove</button></div>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
