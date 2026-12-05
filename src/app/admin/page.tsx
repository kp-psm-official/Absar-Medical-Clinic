import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { pkr, STAFF_ROLES } from "@/lib/utils";
import AddStaffForm from "@/components/AddStaffForm";

export const dynamic = "force-dynamic";

// Admin portal: admin can add / remove / edit ANYTHING — staff, doctors
// (photo, about, fee, main doctor), lab tests, medicines and prices,
// and all fees. Medicines are shown 50 at a time with search because
// the catalogue holds 20,000+ DRAP-priced packs.
export default async function AdminPage({ searchParams }: { searchParams: { q?: string; page?: string; error?: string; cleared?: string } }) {
  const q = (searchParams.q || "").trim();
  const page = Math.max(1, parseInt(searchParams.page || "1", 10) || 1);
  const perPage = 50;
  const medWhere: Prisma.MedicineWhereInput = q
    ? { OR: [{ brandName: { contains: q, mode: "insensitive" } }, { generic: { contains: q, mode: "insensitive" } }, { manufacturer: { contains: q, mode: "insensitive" } }] }
    : {};
  const [staff, doctors, labTests, settings, totalMeds, filteredMeds, medicines] = await Promise.all([
    prisma.staff.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] }),
    prisma.doctor.findMany({ orderBy: { name: "asc" } }),
    prisma.labTest.findMany({ orderBy: { category: "asc" } }),
    prisma.clinicSetting.findMany(),
    prisma.medicine.count(),
    prisma.medicine.count({ where: medWhere }),
    prisma.medicine.findMany({ where: medWhere, orderBy: { brandName: "asc" }, skip: (page - 1) * perPage, take: perPage }),
  ]);
  const medPages = Math.max(1, Math.ceil(filteredMeds / perPage));
  const mainDoctors = doctors.filter((d) => d.mainDoctor);
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const medLink = (p: number) => `/admin?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-amc-navy">Admin Portal</h1>
      <p className="text-sm text-slate-600">This is where the admin manages the clinic: staff, doctors, lab tests, medicines, prices and all fees. To let a member of staff use Reception and Billing as well, tick “Reception + Billing access” on their staff account.</p>

      {searchParams.error === "main-doctors" && <div className="bg-red-100 text-red-900 p-3 rounded font-bold">Only two main doctors are allowed. Please unmark one main doctor in the Doctors list below first, then try again.</div>}
      {searchParams.error === "confirm" && <div className="bg-red-100 text-red-900 p-3 rounded font-bold">Please tick the confirmation box to clear the patients and doctors.</div>}
      {searchParams.cleared && <div className="bg-emerald-100 text-emerald-900 p-3 rounded font-bold">Done. All patients, visits, bills, appointments and doctors have been deleted. Medicines, lab tests and staff accounts are untouched — the clinic starts clean.</div>}

      {/* One clear place to add anyone: Main Doctor (exactly 2),
          other Doctors, Reception staff, or Other Staff. */}
      <AddStaffForm mainDoctors={mainDoctors} />

      {/* Fees */}
      <form action="/api/admin/settings" method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-lg">All fees (managed by Admin)</h2>
        <div className="grid md:grid-cols-4 gap-2">
          <label className="text-sm">Registration fee (PKR)<input name="registrationFee" type="number" defaultValue={get("registrationFee", "200")} className="w-full border rounded p-2" /></label>
          <label className="text-sm">Clinic phone<input name="clinicPhone" defaultValue={get("clinicPhone", "")} className="w-full border rounded p-2" /></label>
          <label className="text-sm">Clinic address<input name="clinicAddress" defaultValue={get("clinicAddress", "")} className="w-full border rounded p-2" /></label>
          <label className="text-sm">Timings<input name="clinicTimings" defaultValue={get("clinicTimings", "")} className="w-full border rounded p-2" /></label>
        </div>
        <p className="text-xs text-slate-500">The consultation fee is set for each doctor below. Lab test prices and medicine prices are set on each test and medicine below.</p>
        <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Save fees &amp; clinic details</button>
      </form>

      {/* Staff */}
      <section className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-lg">Staff ({staff.length}) — edit / remove (add above)</h2>
        {staff.map((s) => (
          <form key={s.id} action="/api/admin/staff/update" method="post" className="grid md:grid-cols-4 gap-2 border-b py-2 text-sm">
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
              <button formAction="/api/admin/staff/delete" className="text-red-600 font-bold">Remove</button></div>
          </form>
        ))}
      </section>

      {/* Doctors */}
      <section className="bg-white rounded-xl p-4 shadow space-y-3">
        <h2 className="font-bold text-lg">Doctors ({doctors.length}) — photo, about, fee, main doctor (add above)</h2>
        <p className="text-xs text-slate-500">Main doctors can see ALL medicines and ALL lab tests in the Doctor portal. Other doctors see only the medicines and tests of their own speciality. Tick “Main doctor” for the two main doctors.</p>
        {doctors.map((d) => (
          <form key={d.id} action="/api/admin/doctor/update" method="post" className="grid md:grid-cols-4 gap-2 border-b py-2 text-sm">
            <input type="hidden" name="id" value={d.id} />
            <input name="name" defaultValue={d.name} className="border rounded p-1" />
            <input name="department" defaultValue={d.department} className="border rounded p-1" />
            <input name="fee" type="number" defaultValue={d.fee} className="border rounded p-1" />
            <input name="qualification" defaultValue={d.qualification} className="border rounded p-1" />
            <input name="photoUrl" defaultValue={d.photoUrl} placeholder="Photo URL" className="border rounded p-1 md:col-span-2" />
            <input name="about" defaultValue={d.about} placeholder="About" className="border rounded p-1 md:col-span-2" />
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="showOnHome" defaultChecked={d.showOnHome} /> Show on home</label>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="mainDoctor" defaultChecked={d.mainDoctor} /> Main doctor</label>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={d.active} value="on" /> Active</label>
            <div className="flex gap-2"><button className="text-amc-dark font-bold">Save</button>
              <button formAction="/api/admin/doctor/delete" className="text-red-600 font-bold">Remove</button></div>
          </form>
        ))}
      </section>

      {/* Lab tests */}
      <section className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-lg">Lab tests ({labTests.length}) — add / edit price / remove</h2>
        <form action="/api/admin/lab-test/add" method="post" className="grid md:grid-cols-4 gap-2 border rounded-lg p-3">
          <input name="name" required placeholder="Test name *" className="border rounded p-2" />
          <input name="category" placeholder="Category e.g. Blood" className="border rounded p-2" />
          <input name="price" type="number" required placeholder="Price PKR *" className="border rounded p-2" />
          <input name="normalRange" placeholder="Normal range" className="border rounded p-2" />
          <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold">Add test</button>
        </form>
        <div className="max-h-96 overflow-auto">
          {labTests.map((t) => (
            <form key={t.id} action="/api/admin/lab-test/update" method="post" className="grid md:grid-cols-5 gap-2 border-b py-1 text-sm">
              <input type="hidden" name="id" value={t.id} />
              <input name="name" defaultValue={t.name} className="border rounded p-1" />
              <input name="category" defaultValue={t.category} className="border rounded p-1" />
              <input name="price" type="number" defaultValue={t.price} className="border rounded p-1" />
              <input name="normalRange" defaultValue={t.normalRange} className="border rounded p-1" />
              <div className="flex gap-2"><button className="text-amc-dark font-bold">Save</button>
                <button formAction="/api/admin/lab-test/delete" className="text-red-600 font-bold">Remove</button></div>
            </form>
          ))}
        </div>
      </section>

      {/* Medicines */}
      <section className="bg-white rounded-xl p-4 shadow space-y-2">
        <h2 className="font-bold text-lg">Medicines ({totalMeds.toLocaleString()}) — add / edit price / remove</h2>
        <p className="text-xs text-slate-500">Pakistan medicines with official DRAP prices (MedInfoBase, snapshot 5 December 2026) plus the AMC curated list. Prices are per pack as listed — please check the MRP on the pack. All imported medicines start at stock 0; update quantities here. The admin can change any price here.</p>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search brand, formula or company…" className="flex-1 border rounded p-2" />
          <button className="bg-amc-navy text-white px-4 rounded font-bold">Search</button>
        </form>
        <form action="/api/admin/medicine/add" method="post" className="grid md:grid-cols-4 gap-2 border rounded-lg p-3">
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
            <form key={m.id} action="/api/admin/medicine/update" method="post" className="grid md:grid-cols-6 gap-2 border-b py-1 text-sm">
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
                <button formAction="/api/admin/medicine/delete" className="text-red-600 font-bold">Remove</button></div>
            </form>
          ))}
        </div>
        {medicines.length === 0 && <p className="text-sm text-slate-500 py-2">No medicines found for “{q}”.</p>}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">Page {page} of {medPages}</span>
          {page > 1 && <a href={medLink(1)} className="border rounded px-3 py-1 font-bold">First</a>}
          {page > 1 && <a href={medLink(page - 1)} className="border rounded px-3 py-1 font-bold">Previous</a>}
          {page < medPages && <a href={medLink(page + 1)} className="border rounded px-3 py-1 font-bold">Next</a>}
          {page < medPages && <a href={medLink(medPages)} className="border rounded px-3 py-1 font-bold">Last</a>}
        </div>
      </section>

      {/* Start clean — delete ALL patients and doctors. Medicines,
          lab tests and staff accounts are NOT touched. */}
      <section className="bg-white rounded-xl p-4 shadow space-y-2 border-2 border-red-200">
        <h2 className="font-bold text-lg text-red-700">Start clean — clear all patients &amp; doctors</h2>
        <p className="text-sm text-slate-600">Deletes every patient, visit, bill, appointment and doctor — including test patients and seeded doctors — so the live clinic starts clean. The medicine catalogue (20,000+ DRAP-priced packs), lab tests and their parameters, and all staff login accounts are <b>not</b> deleted. Please use this once, after testing is finished.</p>
        <form action="/api/admin/clear-data" method="post" className="space-y-2">
          <label className="text-sm flex items-center gap-2 font-bold text-red-700"><input type="checkbox" name="confirm" /> Yes, delete ALL patients, visits, bills, appointments and doctors</label>
          <button className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold">Clear patients &amp; doctors</button>
        </form>
      </section>
    </div>
  );
}
