import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { pkr, STAFF_ROLES } from "@/lib/utils";
import { getStaffSession } from "@/lib/session";
import AddStaffForm from "@/components/AddStaffForm";
import AdminStaffQuickAdd from "@/components/AdminStaffQuickAdd";
import PhotoCropUploader from "@/components/PhotoCropUploader";
import StaffPhotoUploader from "@/components/StaffPhotoUploader";
import { b2DisplayUrl, isB2Configured } from "@/lib/b2";
import { DEPARTMENTS, getDepartmentStatuses } from "@/lib/departments";

export const dynamic = "force-dynamic";

// Admin portal: manage staff, doctors, lab tests, medicines, prices, and fees.
// Admin ONLY: only the admin account can open this page. Any other signed-in
// staff member is sent back to the Dashboard; signed-out visitors go to
// Staff Login (middleware also enforces this). All admin API routes are
// admin-only too (see src/lib/api-route.ts).
export default async function AdminPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string; error?: string; cleared?: string; photo?: string; crop?: string; saved?: string };
}) {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  if (session.role !== "ADMIN") redirect("/dashboard");
  const q = (searchParams.q || "").trim();
  const page = Math.max(1, parseInt(searchParams.page || "1", 10) || 1);
  const perPage = 50;
  const medWhere: Prisma.MedicineWhereInput = q
    ? {
        OR: [
          { brandName: { contains: q, mode: "insensitive" } },
          { generic: { contains: q, mode: "insensitive" } },
          { manufacturer: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [staff, doctors, labTests, settings, totalMeds, filteredMeds, medicines] = await Promise.all([
    prisma.staff.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] }),
    prisma.doctor.findMany({ orderBy: { name: "asc" }, include: { staffAccount: { select: { id: true, username: true } } } }),
    prisma.labTest.findMany({ orderBy: { category: "asc" } }),
    prisma.clinicSetting.findMany(),
    prisma.medicine.count(),
    prisma.medicine.count({ where: medWhere }),
    prisma.medicine.findMany({
      where: medWhere,
      orderBy: { brandName: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  const medPages = Math.max(1, Math.ceil(filteredMeds / perPage));
  const mainDoctors = doctors.filter((d) => d.mainDoctor);
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const statuses = getDepartmentStatuses(settings);
  const gynecologyDescription = DEPARTMENTS.find((d) => d.name === "Gynecology")?.description || "";
  const homepagePhoto = get("homepagePhotoUrl", "");
  const homepageIsDataUrl = homepagePhoto.startsWith("data:");
  const b2Ready = isB2Configured();
  const medLink = (p: number) => `/admin?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-amc-navy">Admin Portal</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage staff accounts, doctors, lab tests, medicines, prices, and clinic fees.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="#departments-section" className="border border-slate-300 bg-white text-amc-navy px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-50 transition">
            Departments
          </a>
          <a href="#add-staff" className="bg-amc-green text-white px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold hover:bg-amc-dark transition">
            + Add Staff / Doctor
          </a>
          <a href="#staff-section" className="border border-slate-300 bg-white text-amc-navy px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-50 transition">
            Staff ({staff.length})
          </a>
          <a href="#doctors-section" className="border border-slate-300 bg-white text-amc-navy px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-50 transition">
            Doctors ({doctors.length})
          </a>
          <a href="#lab-section" className="border border-slate-300 bg-white text-amc-navy px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-50 transition">
            Lab Tests ({labTests.length})
          </a>
          <a href="#medicines-section" className="border border-slate-300 bg-white text-amc-navy px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-50 transition">
            Medicines
          </a>
        </div>
      </div>

      {searchParams.saved === "departments" && (
        <div className="bg-emerald-100 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Done. Department availability and Gynecology details are saved.
        </div>
      )}
      {searchParams.error === "main-doctors" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          Only two main doctors are allowed. Please unmark one main doctor in the Doctors list below first, then try again.
        </div>
      )}
      {searchParams.error === "login-username" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          That login username is already used by another staff account. Please choose a different username for this doctor.
        </div>
      )}
      {searchParams.error === "login-password" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          Please set a login password as well as a username for this doctor, then save again.
        </div>
      )}
      {searchParams.error === "last-admin" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          The last admin account cannot be removed. Add another admin first, then remove this one.
        </div>
      )}
      {searchParams.error === "confirm" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          Please tick the confirmation box to clear the patients and doctors.
        </div>
      )}
      {searchParams.cleared && (
        <div className="bg-emerald-100 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Done. All patients, visits, bills, appointments, and doctors have been deleted. Medicines, lab tests, and staff accounts are untouched.
        </div>
      )}
      {searchParams.photo === "uploaded" && (
        <div className="bg-emerald-100 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Done. The new homepage photo is uploaded and the old photo is deleted. The home page shows the new photo now.
          {searchParams.crop ? ` Cropped to ${searchParams.crop}.` : ""}
        </div>
      )}
      {searchParams.error === "photo" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          Please choose an image file to upload (JPG, PNG, or similar).
        </div>
      )}
      {searchParams.error === "photo-large" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          That photo is too large. Please choose an image under 2 MB.
        </div>
      )}
      {searchParams.error === "b2-not-configured" && (
        <div className="bg-amber-100 text-amber-900 p-3 rounded-lg font-bold text-sm">
          Photo storage (Backblaze B2) is not set up yet. Add the B2 keys in Vercel (B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET_NAME, B2_ENDPOINT, B2_PUBLIC_URL) for Production and Preview, then redeploy. Until then, paste a photo link instead of uploading from your PC.
        </div>
      )}
      {searchParams.error === "b2-upload-failed" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          Upload to photo storage (Backblaze B2) failed. Please check the B2 keys and bucket in Vercel and try again.
        </div>
      )}
      {searchParams.error === "photo-data-url" && (
        <div className="bg-red-100 text-red-900 p-3 rounded-lg font-bold text-sm">
          Photos are no longer stored in the database. Upload the photo from your PC instead of pasting image data.
        </div>
      )}
      {searchParams.photo === "migrated" && (
        <div className="bg-emerald-100 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Done. The homepage photo is now stored in Backblaze B2. No photo data is left in the database.
        </div>
      )}

      <AddStaffForm mainDoctors={mainDoctors} />

      {/* Fees */}
      <form id="fees-section" action="/api/admin/settings" method="post" className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3 scroll-mt-24">
        <h2 className="font-bold text-lg text-amc-navy">Fees &amp; Clinic Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <label className="text-sm block">
            Registration fee (PKR)
            <input name="registrationFee" type="number" defaultValue={get("registrationFee", "200")} className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
          </label>
          <label className="text-sm block">
            Clinic phone
            <input name="clinicPhone" defaultValue={get("clinicPhone", "")} className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
          </label>
          <label className="text-sm block">
            Clinic address
            <input name="clinicAddress" defaultValue={get("clinicAddress", "")} className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
          </label>
          <label className="text-sm block">
            Timings
            <input name="clinicTimings" defaultValue={get("clinicTimings", "")} className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
          </label>
        </div>
        <p className="text-xs text-slate-500">
          Consultation fees are set per doctor below. Lab test prices and medicine prices are set on each item below.
        </p>
        <div>
          <label className="text-sm block">
            Homepage hospital photo (image URL)
            <input name="homepagePhotoUrl" defaultValue={get("homepagePhotoUrl", "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80")} placeholder="https://… image link" className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
          </label>
          <p className="text-xs text-slate-500 mt-1">This photo shows on the home page, next to the main heading. Paste a new image link here and save — the home page updates at once, no code change needed. Leave the current link to keep the current photo.</p>
          {homepageIsDataUrl && b2Ready && (
            <form action="/api/admin/homepage-photo/migrate" method="post" className="mt-2">
              <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm">
                Move current photo to B2 storage
              </button>
              <p className="text-xs text-slate-500 mt-1">The current homepage photo is still stored in the database (large). This moves it to Backblaze B2 photo storage and removes it from the database.</p>
            </form>
          )}
          {homepageIsDataUrl && !b2Ready && (
            <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2 mt-2">
              This photo is still stored in the database (large). Set up Backblaze B2 in Vercel to move it to photo storage.
            </p>
          )}
          {!b2Ready && !homepageIsDataUrl && (
            <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2 mt-2">
              Photo storage (Backblaze B2) is not set up yet — PC photo uploads are off. Add B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET_NAME, B2_ENDPOINT and B2_PUBLIC_URL in Vercel (Production + Preview), then redeploy. Until then, paste photo links instead.
            </p>
          )}
          {get("homepagePhotoUrl", "") && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b2DisplayUrl(get("homepagePhotoUrl", ""))} alt="Current homepage hospital photo" className="mt-2 w-full max-w-sm h-32 object-cover rounded-lg border border-slate-200" />
          )}
        </div>
        <div>
          <PhotoCropUploader />
        </div>
        <button className="w-full sm:w-auto bg-amc-dark text-white px-4 py-2.5 rounded-lg font-bold text-sm">
          Save fees, clinic details &amp; homepage photo
        </button>
      </form>

      {/* Departments & Availability */}
      <form id="departments-section" action="/api/admin/settings" method="post" className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3 scroll-mt-24">
        <h2 className="font-bold text-lg text-amc-navy">Departments &amp; Availability</h2>
        <p className="text-xs text-slate-500">
          Set whether each department can be booked online. A department set to &ldquo;Coming Soon&rdquo; or &ldquo;Temporarily Unavailable&rdquo; cannot be booked &mdash; its doctors are hidden from the booking form and the server refuses any booking for it. Gynecology stays &ldquo;Coming Soon&rdquo; until a specialist is actually available.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DEPARTMENTS.map((dep) => (
            <label key={dep.name} className="text-sm block">
              {dep.name}
              <select name={`departmentStatus_${dep.name}`} defaultValue={statuses[dep.name]} className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-white">
                <option value="ACTIVE">Active</option>
                <option value="COMING_SOON">Coming Soon</option>
                <option value="TEMPORARILY_UNAVAILABLE">Temporarily Unavailable</option>
              </select>
            </label>
          ))}
        </div>
        <div className="border-t border-slate-200 pt-3 space-y-3">
          <h3 className="font-bold text-amc-navy">Gynecology &mdash; details for when it opens</h3>
          <p className="text-xs text-slate-500">
            Save the specialist details here in advance. They are shown on the website only once Gynecology is set to Active above &mdash; until then no specialist name, fee, or availability is shown anywhere.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-sm block">
              Specialist name
              <input name="departmentGynecologySpecialist" defaultValue={get("departmentGynecologySpecialist", "")} placeholder="e.g. Dr. …" className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
            </label>
            <label className="text-sm block">
              Qualifications
              <input name="departmentGynecologyQualifications" defaultValue={get("departmentGynecologyQualifications", "")} placeholder="e.g. MBBS, FCPS" className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
            </label>
            <label className="text-sm block">
              Consultation fee (PKR)
              <input name="departmentGynecologyFee" type="number" defaultValue={get("departmentGynecologyFee", "")} placeholder="e.g. 1000" className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
            </label>
            <label className="text-sm block">
              Availability
              <input name="departmentGynecologyAvailability" defaultValue={get("departmentGynecologyAvailability", "")} placeholder="e.g. Mon, Wed, Fri 10:00 AM – 1:00 PM" className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
            </label>
          </div>
          <label className="text-sm block">
            Description
            <textarea name="departmentGynecologyDescription" rows={3} defaultValue={get("departmentGynecologyDescription", gynecologyDescription)} className="mt-1 w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
          </label>
        </div>
        <button className="w-full sm:w-auto bg-amc-dark text-white px-4 py-2.5 rounded-lg font-bold text-sm">
          Save departments &amp; availability
        </button>
      </form>

      {/* Staff */}
      <section id="staff-section" className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4 scroll-mt-24">
        <AdminStaffQuickAdd staffCount={staff.length} />
        <div className="divide-y divide-slate-200">
          {staff.map((s) => (
            <form key={s.id} action="/api/admin/staff/update" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 py-3 text-sm">
              <input type="hidden" name="id" value={s.id} />
              <input name="name" defaultValue={s.name} className="border border-slate-300 rounded-lg p-2" />
              <select name="role" defaultValue={s.role} className="border border-slate-300 rounded-lg p-2 bg-white">
                {STAFF_ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
              <input name="username" defaultValue={s.username || ""} placeholder="Username" className="border border-slate-300 rounded-lg p-2" />
              <input name="password" type="password" placeholder="New password (optional)" className="border border-slate-300 rounded-lg p-2" />
              <input name="department" defaultValue={s.department} placeholder="Department" className="border border-slate-300 rounded-lg p-2" />
              <StaffPhotoUploader name="photoUrl" defaultValue={s.photoUrl} kind="staff" />
              <input name="about" defaultValue={s.about} placeholder="About" className="border border-slate-300 rounded-lg p-2 sm:col-span-2 md:col-span-1" />
              <label className="text-xs flex items-center gap-1.5 py-1">
                <input type="checkbox" name="showOnHome" defaultChecked={s.showOnHome} className="w-4 h-4" /> Show on home
              </label>
              <label className="text-xs flex items-center gap-1.5 py-1">
                <input type="checkbox" name="canReceptionBilling" defaultChecked={s.canReceptionBilling} className="w-4 h-4" /> Reception+Billing
              </label>
              <label className="text-xs flex items-center gap-1.5 py-1">
                <input type="checkbox" name="active" defaultChecked={s.active} value="on" className="w-4 h-4" /> Active
              </label>
              <div className="flex gap-4 items-center py-1">
                <button className="text-amc-dark font-bold hover:underline">Save</button>
                <button formAction="/api/admin/staff/delete" className="text-red-600 font-bold hover:underline">Remove</button>
              </div>
            </form>
          ))}
        </div>
      </section>

      {/* Doctors */}
      <section id="doctors-section" className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3 scroll-mt-24">
        <h2 className="font-bold text-lg text-amc-navy">Doctors ({doctors.length})</h2>
        <p className="text-xs text-slate-500">
          Main doctors can see all medicines and lab tests in the Doctor portal. Other doctors see only their speciality&apos;s medicines and tests.
          Each doctor can have their own login: set the login username and password here and the doctor signs in at Staff Login and opens the Doctor portal.
          Leave the password blank to keep the current one.
        </p>
        <div className="divide-y divide-slate-200">
          {doctors.map((d) => (
            <form key={d.id} action="/api/admin/doctor/update" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 py-3 text-sm">
              <input type="hidden" name="id" value={d.id} />
              <input name="name" defaultValue={d.name} className="border border-slate-300 rounded-lg p-2" />
              <input name="department" defaultValue={d.department} className="border border-slate-300 rounded-lg p-2" />
              <input name="fee" type="number" defaultValue={d.fee} className="border border-slate-300 rounded-lg p-2" />
              <input name="qualification" defaultValue={d.qualification} className="border border-slate-300 rounded-lg p-2" />
              <input name="loginUsername" defaultValue={d.staffAccount?.username || ""} placeholder="Login username" className="border border-slate-300 rounded-lg p-2" />
              <input name="loginPassword" type="password" placeholder="New login password (blank = keep)" className="border border-slate-300 rounded-lg p-2" />
              <StaffPhotoUploader name="photoUrl" defaultValue={d.photoUrl} kind="doctor" />
              <input name="about" defaultValue={d.about} placeholder="About" className="border border-slate-300 rounded-lg p-2 sm:col-span-2" />
              <label className="text-xs flex items-center gap-1.5 py-1">
                <input type="checkbox" name="showOnHome" defaultChecked={d.showOnHome} className="w-4 h-4" /> Show on home
              </label>
              <label className="text-xs flex items-center gap-1.5 py-1">
                <input type="checkbox" name="mainDoctor" defaultChecked={d.mainDoctor} className="w-4 h-4" /> Main doctor
              </label>
              <label className="text-xs flex items-center gap-1.5 py-1">
                <input type="checkbox" name="active" defaultChecked={d.active} value="on" className="w-4 h-4" /> Active
              </label>
              <div className="flex gap-4 items-center py-1">
                <button className="text-amc-dark font-bold hover:underline">Save</button>
                <button formAction="/api/admin/doctor/delete" className="text-red-600 font-bold hover:underline">Remove</button>
              </div>
            </form>
          ))}
        </div>
      </section>

      {/* Lab tests */}
      <section id="lab-section" className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3 scroll-mt-24">
        <h2 className="font-bold text-lg text-amc-navy">Lab Tests ({labTests.length})</h2>
        <form action="/api/admin/lab-test/add" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 border border-slate-200 rounded-lg p-3">
          <input name="name" required placeholder="Test name *" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="category" placeholder="Category (e.g. Blood)" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="price" type="number" required placeholder="Price PKR *" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="normalRange" placeholder="Normal range" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <button className="bg-amc-dark text-white px-4 py-2 rounded-lg font-bold text-sm">Add test</button>
        </form>
        <div className="max-h-96 overflow-auto divide-y divide-slate-200">
          {labTests.map((t) => (
            <form key={t.id} action="/api/admin/lab-test/update" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 py-2 text-sm">
              <input type="hidden" name="id" value={t.id} />
              <input name="name" defaultValue={t.name} className="border border-slate-300 rounded p-1.5" />
              <input name="category" defaultValue={t.category} className="border border-slate-300 rounded p-1.5" />
              <input name="price" type="number" defaultValue={t.price} className="border border-slate-300 rounded p-1.5" />
              <input name="normalRange" defaultValue={t.normalRange} className="border border-slate-300 rounded p-1.5" />
              <div className="flex gap-4 items-center">
                <button className="text-amc-dark font-bold hover:underline">Save</button>
                <button formAction="/api/admin/lab-test/delete" className="text-red-600 font-bold hover:underline">Remove</button>
              </div>
            </form>
          ))}
        </div>
      </section>

      {/* Medicines */}
      <section id="medicines-section" className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3 scroll-mt-24">
        <h2 className="font-bold text-lg text-amc-navy">Medicines ({totalMeds.toLocaleString()})</h2>
        <p className="text-xs text-slate-500">
          Official DRAP prices (MedInfoBase, snapshot 5 December 2026) plus the AMC curated list. Imported medicines start at stock 0.
        </p>
        <form className="flex flex-col sm:flex-row gap-2">
          <input name="q" defaultValue={q} placeholder="Search brand, formula, or company…" className="flex-1 border border-slate-300 rounded-lg p-2.5 text-sm" />
          <button className="bg-amc-navy text-white px-5 py-2.5 rounded-lg font-bold text-sm">Search</button>
        </form>
        <form action="/api/admin/medicine/add" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 border border-slate-200 rounded-lg p-3">
          <input name="brandName" required placeholder="Brand name *" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="generic" required placeholder="Formula / generic *" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="strength" placeholder="Strength" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="category" placeholder="Category" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="dosageForm" placeholder="Form (e.g. Tablet)" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="manufacturer" placeholder="Manufacturer" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="packSize" placeholder="Pack size (e.g. 10 tablets)" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="tabletsPerPack" type="number" defaultValue={10} placeholder="Tablets per pack" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="stock" type="number" defaultValue={0} placeholder="Stock" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="price" type="number" required placeholder="Price PKR (per pack) *" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <input name="expiry" placeholder="Expiry (e.g. 2027-06)" className="border border-slate-300 rounded-lg p-2 text-sm" />
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm">Add medicine</button>
        </form>
        <div className="max-h-96 overflow-auto divide-y divide-slate-200">
          {medicines.map((m) => (
            <form key={m.id} action="/api/admin/medicine/update" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2 py-2 text-sm">
              <input type="hidden" name="id" value={m.id} />
              <input name="brandName" defaultValue={m.brandName} className="border border-slate-300 rounded p-1.5" />
              <input name="generic" defaultValue={m.generic} className="border border-slate-300 rounded p-1.5" />
              <input name="strength" defaultValue={m.strength} className="border border-slate-300 rounded p-1.5" />
              <input name="price" type="number" defaultValue={m.price} className="border border-slate-300 rounded p-1.5" />
              <input name="stock" type="number" defaultValue={m.stock} className="border border-slate-300 rounded p-1.5" />
              <input name="category" defaultValue={m.category} className="hidden" />
              <input name="dosageForm" defaultValue={m.dosageForm} className="hidden" />
              <input name="manufacturer" defaultValue={m.manufacturer} className="hidden" />
              <input name="packSize" defaultValue={m.packSize} className="hidden" />
              <input name="tabletsPerPack" type="number" defaultValue={m.tabletsPerPack} className="hidden" />
              <input name="expiry" defaultValue={m.expiry} className="hidden" />
              <div className="flex flex-wrap gap-3 items-center">
                <span className="text-xs text-slate-500">{pkr(m.price)} / {m.packSize}</span>
                <button className="text-amc-dark font-bold hover:underline">Save</button>
                <button formAction="/api/admin/medicine/delete" className="text-red-600 font-bold hover:underline">Remove</button>
              </div>
            </form>
          ))}
        </div>
        {medicines.length === 0 && <p className="text-sm text-slate-500 py-2">No medicines found for &ldquo;{q}&rdquo;.</p>}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">Page {page} of {medPages}</span>
          {page > 1 && <a href={medLink(1)} className="border border-slate-300 rounded px-3 py-1.5 font-bold">First</a>}
          {page > 1 && <a href={medLink(page - 1)} className="border border-slate-300 rounded px-3 py-1.5 font-bold">Previous</a>}
          {page < medPages && <a href={medLink(page + 1)} className="border border-slate-300 rounded px-3 py-1.5 font-bold">Next</a>}
          {page < medPages && <a href={medLink(medPages)} className="border border-slate-300 rounded px-3 py-1.5 font-bold">Last</a>}
        </div>
      </section>

      {/* Start clean */}
      <section className="bg-white rounded-xl p-4 sm:p-5 shadow-sm space-y-2 border-2 border-red-200">
        <h2 className="font-bold text-lg text-red-700">Start clean &mdash; clear all patients &amp; doctors</h2>
        <p className="text-sm text-slate-600">
          Deletes every patient, visit, bill, appointment, and doctor so the live clinic starts clean. Medicines, lab tests, and staff login accounts are <b>not</b> deleted.
        </p>
        <form action="/api/admin/clear-data" method="post" className="space-y-2.5">
          <label className="text-sm flex items-start gap-2 font-bold text-red-700">
            <input type="checkbox" name="confirm" className="w-4 h-4 mt-0.5" />
            <span>Yes, delete ALL patients, visits, bills, appointments, and doctors</span>
          </label>
          <button className="w-full sm:w-auto bg-red-600 text-white px-4 py-2.5 rounded-lg font-bold text-sm">
            Clear patients &amp; doctors
          </button>
        </form>
      </section>
    </div>
  );
}
