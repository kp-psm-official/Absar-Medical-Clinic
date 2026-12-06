import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { pkr } from "@/lib/utils";
import { getActiveStaffRecord, hasPermission } from "@/lib/session";
import { canAccessPortal } from "@/lib/rbac";
import { PHARMACY_QUEUE_STATUSES, visitStatusBadgeClass, visitStatusLabel } from "@/lib/workflow";
import MedicinePicker from "@/components/MedicinePicker";
import HmsNav from "@/components/HmsNav";
import DeptNotifications from "@/components/DeptNotifications";
import PortalRestricted from "@/components/PortalRestricted";

export const dynamic = "force-dynamic";

export default async function PharmacyPage({
  searchParams,
}: {
  searchParams: {
    q?: string;
    page?: string;
    dispensed?: string;
    flagged?: string;
    medSaved?: string;
    error?: string;
  };
}) {
  const staff = await getActiveStaffRecord();
  if (!staff) redirect("/staff-login");
  if (!canAccessPortal(staff, "pharmacy")) {
    return (
      <PortalRestricted
        staff={staff}
        portalName="Pharmacy Portal"
        allowedRolesText="Super Administrator, Pharmacist, or Doctor"
      />
    );
  }

  const canDispense = hasPermission(staff, "PHARMACY_DISPENSE");
  const canInventory = hasPermission(staff, "PHARMACY_INVENTORY");

  const q = (searchParams.q || "").trim();
  const page = Math.max(1, parseInt(searchParams.page || "1", 10) || 1);
  const perPage = 50;
  const where: Prisma.MedicineWhereInput = q
    ? {
        OR: [
          { brandName: { contains: q, mode: "insensitive" } },
          { generic: { contains: q, mode: "insensitive" } },
          { manufacturer: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [visits, totalMeds, lowCount, filteredMeds, medicines, lowStockList, batches, direct] =
    await Promise.all([
      prisma.visit.findMany({
        where: { status: { in: PHARMACY_QUEUE_STATUSES } },
        orderBy: { createdAt: "asc" },
        include: {
          patient: true,
          doctor: true,
          prescriptions: { where: { finalized: true }, include: { medicine: true }, orderBy: { id: "asc" } },
          bill: true,
        },
      }),
      prisma.medicine.count(),
      prisma.medicine.count({ where: { stock: { lte: 10 } } }),
      prisma.medicine.count({ where }),
      prisma.medicine.findMany({
        where,
        orderBy: { brandName: "asc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.medicine.findMany({
        where: { stock: { lte: 10 } },
        orderBy: { stock: "asc" },
        take: 10,
      }),
      prisma.medicineBatch.findMany({
        where: { qty: { gt: 0 }, expiry: { not: "" } },
        orderBy: { expiry: "asc" },
        take: 10,
        include: { medicine: true },
      }),
      prisma.directSale.findMany({
        where: { kind: "PHARMACY" },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { patient: true },
      }),
    ]);

  const pages = Math.max(1, Math.ceil(filteredMeds / perPage));
  const pageLink = (p: number) => `/pharmacy?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="space-y-5">
      <HmsNav staff={staff} />

      <div>
        <h1 className="text-2xl font-extrabold text-amc-navy">Pharmacy &amp; Dispensary</h1>
        <p className="text-sm text-slate-600">
          Verify settled billing before dispensing, track partial/full quantities with batch numbers, flag unavailable items to doctors, and manage stock inventory.
        </p>
      </div>

      <DeptNotifications dept="PHARMACY" backPath="/pharmacy" />

      {searchParams.dispensed && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Prescription dispensing recorded and stock deducted cleanly.
        </div>
      )}
      {searchParams.flagged && (
        <div className="bg-amber-100 border border-amber-300 text-amber-900 p-3 rounded-lg font-bold text-sm">
          Unavailable medicine flagged and prescribing doctor notified.
        </div>
      )}
      {searchParams.medSaved && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 p-3 rounded-lg font-bold text-sm">
          Medicine catalogue updated ({searchParams.medSaved}).
        </div>
      )}
      {searchParams.error === "medicine-in-use" && (
        <div className="bg-amber-100 border border-amber-300 text-amber-900 p-3 rounded-lg font-bold text-sm">
          This medicine cannot be removed because it is linked to historical patient prescriptions. You can set its stock to 0 instead.
        </div>
      )}
      {searchParams.error === "unpaid" && (
        <div className="bg-red-100 border border-red-300 text-red-900 p-3 rounded-lg font-bold text-sm">
          Cannot dispense: patient bill must be paid at Billing counter first.
        </div>
      )}
      {searchParams.error === "no-medicine" && (
        <div className="bg-amber-100 border border-amber-300 text-amber-900 p-3 rounded-lg font-bold text-sm">
          Please select at least one medicine.
        </div>
      )}

      {/* Paid Prescription Dispensing Queue */}
      <div className="bg-white rounded-xl p-4 shadow space-y-4">
        <h2 className="font-bold text-amc-navy">Prescriptions Ready for Pharmacy ({visits.length})</h2>
        {visits.length === 0 && (
          <p className="text-sm text-slate-500">
            No prescriptions are waiting at the Pharmacy. Bills must be finalized and paid at Billing first.
          </p>
        )}

        {visits.map((v) => {
          const isPaid = Boolean(v.bill && (v.bill.paid || v.bill.status === "PAID"));
          const activeItems = v.prescriptions.filter((p) => !p.dispensed && !p.unavailable);

          return (
            <div key={v.id} className="border rounded-xl p-4 bg-slate-50 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <div className="font-extrabold text-base text-amc-navy">
                    {v.patient.name} &mdash; {v.doctor.name}
                  </div>
                  <div className="text-xs text-slate-600">
                    Visit #{v.id} &middot; Phone: {v.patient.phone} &middot;{" "}
                    <span className={`px-2 py-0.5 rounded-full font-bold ${visitStatusBadgeClass(v.status)}`}>
                      {visitStatusLabel(v.status)}
                    </span>
                  </div>
                </div>
                <div className="text-right text-xs">
                  {v.bill ? (
                    <Link
                      href={`/billing/${v.bill.id}`}
                      className={`inline-block font-bold px-2.5 py-1 rounded-full ${
                        isPaid ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"
                      }`}
                    >
                      Bill #{v.bill.id}: {pkr(v.bill.total)} ({v.bill.status})
                    </Link>
                  ) : (
                    <span className="font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-900">
                      No Bill Created
                    </span>
                  )}
                </div>
              </div>

              {!isPaid && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-2 rounded text-xs font-bold">
                  Dispensing blocked until Bill is marked PAID at Reception Billing.
                </div>
              )}

              {canDispense && isPaid && activeItems.length > 0 && (
                <form action="/api/pharmacy/dispense" method="post" className="space-y-2">
                  <input type="hidden" name="visitId" value={v.id} />
                  {activeItems.map((p) => {
                    const remaining = Math.max(0, p.qty - p.dispensedQty);
                    return (
                      <div key={p.id} className="bg-white border rounded-lg p-2.5 grid md:grid-cols-12 gap-2 items-center text-xs">
                        <div className="md:col-span-6">
                          <div className="font-bold text-sm text-amc-navy">
                            {p.medicine.brandName} ({p.medicine.generic} {p.medicine.strength})
                          </div>
                          <div className="text-slate-600">
                            Ordered: <b>{p.qty} {p.unit === "BOX" ? "box" : "tabs"}</b> (Remaining: {remaining}) &middot;{" "}
                            {p.dosage} {p.frequency ? `· ${p.frequency}` : ""} {p.duration ? `· ${p.duration}` : ""}
                          </div>
                          <div className={p.medicine.stock <= p.medicine.lowStockAt ? "text-red-600 font-bold" : "text-slate-500"}>
                            Current stock (tablets/units): {p.medicine.stock} &middot; {pkr(p.price * p.qty)}
                          </div>
                        </div>
                        <label className="md:col-span-3">
                          Dispense Qty
                          <input
                            name={`dispenseQty_${p.id}`}
                            type="number"
                            min={0}
                            max={remaining}
                            defaultValue={remaining}
                            className="w-full border rounded p-1.5 text-sm mt-0.5"
                          />
                        </label>
                        <label className="md:col-span-3">
                          Batch No (optional)
                          <input
                            name={`batch_${p.id}`}
                            defaultValue={p.batchNo}
                            placeholder="Batch #"
                            className="w-full border rounded p-1.5 text-sm mt-0.5"
                          />
                        </label>
                      </div>
                    );
                  })}
                  <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
                    Dispense Selected Quantities
                  </button>
                </form>
              )}

              {/* Flag Unavailable Medicine to Doctor (kept outside dispense form to avoid nested forms) */}
              {canDispense && activeItems.length > 0 && (
                <div className="border-t pt-2 space-y-1.5">
                  <div className="text-xs font-bold text-slate-600">Out of stock? Flag specific item to Doctor:</div>
                  {activeItems.map((p) => (
                    <form key={p.id} action="/api/pharmacy/flag-unavailable" method="post" className="flex flex-wrap gap-1.5 items-center text-xs">
                      <input type="hidden" name="itemId" value={p.id} />
                      <span className="font-semibold text-slate-700 w-48 truncate">{p.medicine.brandName}</span>
                      <input name="note" placeholder="Reason / ask alternative" className="border rounded px-2 py-1 flex-1 min-w-[160px] bg-white" />
                      <button className="bg-amber-600 text-white px-2.5 py-1 rounded font-bold">
                        Flag Unavailable
                      </button>
                    </form>
                  ))}
                </div>
              )}

              {/* Already Dispensed or Flagged Summary */}
              {v.prescriptions.some((p) => p.dispensed || p.unavailable) && (
                <div className="text-xs text-slate-600 border-t pt-2 space-y-1">
                  {v.prescriptions
                    .filter((p) => p.dispensed || p.unavailable)
                    .map((p) => (
                      <div key={p.id}>
                        {p.medicine.brandName}:{" "}
                        {p.unavailable ? (
                          <span className="text-red-700 font-bold">Flagged Unavailable ({p.unavailableNote})</span>
                        ) : (
                          <span className="text-emerald-700 font-bold">
                            Dispensed {p.dispensedQty} {p.batchNo ? `(Batch ${p.batchNo})` : ""}
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Low Stock & Batch Expiry Strip */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold text-red-700 text-sm">Low-Stock Medicine Alerts ({lowCount.toLocaleString()} total &le; 10)</h2>
          {lowStockList.length === 0 ? (
            <p className="text-xs text-slate-500">All medicines stocked above threshold.</p>
          ) : (
            <ul className="text-xs divide-y">
              {lowStockList.map((m) => (
                <li key={m.id} className="py-1.5 flex justify-between">
                  <span className="truncate pr-2">
                    <b>{m.brandName}</b> ({m.generic})
                  </span>
                  <span className="font-bold text-red-600 shrink-0">Stock: {m.stock}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold text-amc-navy text-sm">Tracked Batches by Earliest Expiry</h2>
          {batches.length === 0 ? (
            <p className="text-xs text-slate-500">No batch expiry records entered yet. Add batch &amp; expiry when restocking below.</p>
          ) : (
            <ul className="text-xs divide-y">
              {batches.map((b) => (
                <li key={b.id} className="py-1.5 flex justify-between">
                  <span>
                    <b>{b.medicine.brandName}</b> &middot; Batch {b.batchNo} &middot; Qty {b.qty}
                  </span>
                  <span className="font-bold text-amber-800">Exp: {b.expiry}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Direct Pharmacy Sale Counter */}
      {canDispense && (
        <form action="/api/pharmacy/direct-sale" method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
          <h2 className="font-bold text-amc-navy">Direct Pharmacy Sale &mdash; Walk-In Counter</h2>
          <p className="text-xs text-slate-600">
            For over-the-counter purchases without a clinic visit. Stock is strictly validated and deducted automatically; Reception completes payment collection.
          </p>
          <div className="grid md:grid-cols-3 gap-2">
            <input name="name" required placeholder="Patient name *" className="border rounded p-2 text-sm" />
            <input name="fatherName" placeholder="Father name" className="border rounded p-2 text-sm" />
            <input name="cnic" placeholder="CNIC" className="border rounded p-2 text-sm" />
            <input name="phone" required placeholder="Phone *" className="border rounded p-2 text-sm" />
            <input name="age" type="number" placeholder="Age" className="border rounded p-2 text-sm" />
            <select name="gender" className="border rounded p-2 text-sm">
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-2 items-start">
              <div className="md:col-span-2">
                <MedicinePicker name={`medicineId${i}`} placeholder={`Medicine ${i} — type name or formula…`} />
              </div>
              <select name={`unit${i}`} className="border rounded p-2 text-sm">
                <option value="TABLET">Tablets</option>
                <option value="BOX">Whole box / pack</option>
              </select>
              <input name={`qty${i}`} type="number" defaultValue={1} min={1} className="border rounded p-2 text-sm" />
            </div>
          ))}
          <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm">
            Sell &amp; print pharmacy receipt
          </button>
        </form>
      )}

      {direct.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow">
          <h2 className="font-bold text-amc-navy mb-2">Recent Direct Pharmacy Sales</h2>
          <ul className="text-sm space-y-1">
            {direct.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 border-b py-1.5">
                <span>
                  {s.patient.name} &mdash; {s.createdAt.toLocaleString()} &mdash; {pkr(s.total)} &middot;{" "}
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${s.paid ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
                    {s.paid ? "Paid" : "Awaiting Reception Payment"}
                  </span>
                </span>
                <Link href={`/direct/${s.id}`} className="text-amc-dark font-bold underline">
                  Print receipt
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Medicine Catalogue: Full Add, Edit, Remove & Batch Restock */}
      <div className="bg-white rounded-xl p-4 shadow space-y-4">
        <div>
          <h2 className="font-bold text-amc-navy">
            Medicine Management &amp; Catalogue ({totalMeds.toLocaleString()}) &mdash; {lowCount.toLocaleString()} low stock
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pharmacy can add, edit, price, restock, and remove medicines directly.
          </p>
        </div>

        {canInventory && (
          <form action="/api/admin/medicine/add" method="post" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 border border-slate-200 rounded-lg p-3 bg-slate-50">
            <input type="hidden" name="returnTo" value="/pharmacy" />
            <div className="sm:col-span-2 md:col-span-4 text-xs font-bold text-amc-navy">Add New Medicine</div>
            <input name="brandName" required placeholder="Brand name *" className="border rounded p-2 text-xs bg-white" />
            <input name="generic" required placeholder="Generic / formula *" className="border rounded p-2 text-xs bg-white" />
            <input name="strength" placeholder="Strength (e.g. 500mg)" className="border rounded p-2 text-xs bg-white" />
            <input name="category" placeholder="Category (e.g. Antibiotics)" className="border rounded p-2 text-xs bg-white" />
            <input name="dosageForm" placeholder="Dosage form (Tablet/Syrup)" className="border rounded p-2 text-xs bg-white" />
            <input name="manufacturer" placeholder="Manufacturer" className="border rounded p-2 text-xs bg-white" />
            <input name="packSize" placeholder="Pack size (10 tablets)" className="border rounded p-2 text-xs bg-white" />
            <input name="tabletsPerPack" type="number" defaultValue={10} min={1} placeholder="Tabs per pack" className="border rounded p-2 text-xs bg-white" />
            <input name="price" type="number" required min={0} placeholder="Sale price PKR *" className="border rounded p-2 text-xs bg-white" />
            <input name="purchasePrice" type="number" defaultValue={0} min={0} placeholder="Purchase price" className="border rounded p-2 text-xs bg-white" />
            <input name="stock" type="number" defaultValue={0} min={0} placeholder="Initial stock" className="border rounded p-2 text-xs bg-white" />
            <input name="supplier" placeholder="Supplier" className="border rounded p-2 text-xs bg-white" />
            <input name="expiry" type="month" title="Expiry month" className="border rounded p-2 text-xs bg-white" />
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-xs sm:col-span-2">
              + Add Medicine
            </button>
          </form>
        )}

        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search brand, formula or company…" className="flex-1 border rounded p-2 text-sm" />
          <button className="bg-amc-navy text-white px-4 rounded font-bold text-sm">Search</button>
        </form>

        <div className="space-y-2">
          {medicines.map((m) => (
            <div key={m.id} className={`border rounded-lg p-3 text-xs space-y-2 ${m.stock <= m.lowStockAt ? "bg-red-50/70 border-red-200" : "bg-white border-slate-200"}`}>
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-sm text-amc-navy">{m.brandName}</span> ({m.generic} {m.strength}) &middot;{" "}
                  <span className="text-slate-600">
                    {m.category} &middot; {m.dosageForm} &middot; {m.manufacturer} &middot; {m.packSize}
                    {m.drapRegNo ? ` · DRAP ${m.drapRegNo}` : ""}
                  </span>
                </div>
                <div className="font-bold">
                  {pkr(m.price)} &middot; <span className={m.stock <= m.lowStockAt ? "text-red-700" : "text-emerald-700"}>Stock: {m.stock}</span>
                </div>
              </div>

              {canInventory && (
                <div className="space-y-1.5 pt-1 border-t">
                  <form action="/api/admin/medicine/update" method="post" className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5 items-center">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="returnTo" value="/pharmacy" />
                    <input name="brandName" defaultValue={m.brandName} title="Brand Name" className="border rounded p-1.5 bg-white" />
                    <input name="generic" defaultValue={m.generic} title="Generic Formula" className="border rounded p-1.5 bg-white" />
                    <input name="strength" defaultValue={m.strength} title="Strength" className="border rounded p-1.5 bg-white" />
                    <input name="category" defaultValue={m.category} title="Category" className="border rounded p-1.5 bg-white" />
                    <input name="price" type="number" defaultValue={m.price} min={0} title="Sale Price (PKR)" className="border rounded p-1.5 bg-white" />
                    <input name="stock" type="number" defaultValue={m.stock} min={0} title="Total Stock" className="border rounded p-1.5 bg-white" />
                    <input type="hidden" name="dosageForm" value={m.dosageForm} />
                    <input type="hidden" name="manufacturer" value={m.manufacturer} />
                    <input type="hidden" name="packSize" value={m.packSize} />
                    <input type="hidden" name="tabletsPerPack" value={m.tabletsPerPack} />
                    <input type="hidden" name="expiry" value={m.expiry} />
                    <input type="hidden" name="supplier" value={m.supplier} />
                    <div className="flex gap-2 items-center">
                      <button className="bg-amc-navy text-white px-2.5 py-1.5 rounded font-bold">Save Edit</button>
                      <button formAction="/api/admin/medicine/delete" className="text-red-600 font-bold hover:underline">Remove</button>
                    </div>
                  </form>

                  <form action="/api/pharmacy/update-stock" method="post" className="flex flex-wrap gap-1.5 items-center">
                    <input type="hidden" name="id" value={m.id} />
                    <span className="text-slate-500 font-semibold">Batch Restock:</span>
                    <input name="stock" type="number" min={0} defaultValue={m.stock} placeholder="Stock" className="w-20 border rounded p-1 bg-white" />
                    <input name="batchNo" placeholder="Batch #" className="w-24 border rounded p-1 bg-white" />
                    <input name="expiry" type="month" defaultValue={m.expiry} className="w-32 border rounded p-1 bg-white" />
                    <input name="supplier" defaultValue={m.supplier} placeholder="Supplier" className="w-28 border rounded p-1 bg-white" />
                    <button className="text-amc-dark font-bold underline">Update Stock &amp; Batch</button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
        {medicines.length === 0 && <p className="text-sm text-slate-500 py-2">No medicines found for “{q}”.</p>}
        <div className="flex flex-wrap items-center gap-2 mt-3 text-sm">
          <span className="text-slate-500">
            Page {page} of {pages}
            {q ? ` — ${medicines.length} shown for “${q}”` : ""}
          </span>
          {page > 1 && (
            <a href={pageLink(1)} className="border rounded px-3 py-1 font-bold">
              First
            </a>
          )}
          {page > 1 && (
            <a href={pageLink(page - 1)} className="border rounded px-3 py-1 font-bold">
              Previous
            </a>
          )}
          {page < pages && (
            <a href={pageLink(page + 1)} className="border rounded px-3 py-1 font-bold">
              Next
            </a>
          )}
          {page < pages && (
            <a href={pageLink(pages)} className="border rounded px-3 py-1 font-bold">
              Last
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
