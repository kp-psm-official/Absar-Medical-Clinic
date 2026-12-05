"use client";

import { useState } from "react";

// Admin portal form to add any doctor or staff account.
// Clicking one of the role buttons switches immediately between Staff and Doctor fields.
export default function AddStaffForm({
  mainDoctors,
}: {
  mainDoctors: { id: number; name: string }[];
}) {
  const [type, setType] = useState<"other" | "reception" | "doctor" | "main-doctor">("other");
  const isDoctor = type === "main-doctor" || type === "doctor";
  const mainFull = mainDoctors.length >= 2;

  const tabs: { id: "other" | "reception" | "doctor" | "main-doctor"; label: string; disabled?: boolean }[] = [
    { id: "other", label: "+ Add Staff (Lab / Pharmacy / Nurse / Admin)" },
    { id: "reception", label: "+ Add Reception Staff" },
    { id: "doctor", label: "+ Add Doctor" },
    { id: "main-doctor", label: `+ Add Main Doctor (${mainDoctors.length}/2)`, disabled: mainFull },
  ];

  return (
    <form
      id="add-staff"
      action={isDoctor ? "/api/admin/doctor/add" : "/api/admin/staff/add"}
      method="post"
      className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4 scroll-mt-24"
    >
      <div className="space-y-1">
        <h2 className="font-bold text-lg text-amc-navy">Add Staff or Doctor</h2>
        <p className="text-sm text-slate-600">
          Choose the role below, fill in the details, and save. Doctors and staff appear on the home page only when &ldquo;Show on home page&rdquo; is ticked and a photo URL is added.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={tab.disabled}
            onClick={() => setType(tab.id)}
            className={`px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-bold border transition ${
              type === tab.id
                ? "bg-amc-navy text-white border-amc-navy"
                : "bg-slate-50 text-amc-navy border-slate-300 hover:bg-slate-100"
            } disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {type === "main-doctor" && (
        <p className="text-sm bg-emerald-50 text-emerald-900 p-2.5 rounded-lg border border-emerald-200">
          Main doctors ({mainDoctors.length} of 2): {mainDoctors.map((d) => d.name).join(", ") || "none yet"}. A main doctor sees all medicines and lab tests in the Doctor portal.
        </p>
      )}
      {type === "doctor" && mainDoctors.length > 0 && (
        <p className="text-xs text-slate-500">
          Current main doctors: {mainDoctors.map((d) => d.name).join(", ")}. To promote another doctor, unmark one in the Doctors list below first.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <input
          name="name"
          required
          placeholder="Full name *"
          className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
        />

        {isDoctor ? (
          <>
            <input
              name="department"
              required
              placeholder="Department / Speciality * (e.g. General Medicine)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="fee"
              type="number"
              required
              placeholder="Consultation fee PKR *"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="qualification"
              placeholder="Qualification (e.g. MBBS, FCPS)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="photoUrl"
              placeholder="Photo URL (paste image link)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="about"
              placeholder="About this doctor"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input type="hidden" name="mainDoctor" value={type === "main-doctor" ? "on" : ""} />
            <label className="text-sm flex items-center gap-2 py-1 sm:col-span-2 md:col-span-3">
              <input type="checkbox" name="showOnHome" className="w-4 h-4" />
              <span>Show on home page (requires photo URL)</span>
            </label>
          </>
        ) : (
          <>
            {type === "other" ? (
              <select name="role" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="LAB">Lab Technician</option>
                <option value="PHARMACIST">Pharmacist</option>
                <option value="NURSE">Nurse</option>
                <option value="RECEPTIONIST">Receptionist</option>
                <option value="ADMIN">Clinic Admin</option>
                <option value="OTHER">Other Staff</option>
              </select>
            ) : (
              <input type="hidden" name="role" value="RECEPTIONIST" />
            )}
            <input
              name="department"
              placeholder="Department"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="phone"
              placeholder="Phone number"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="username"
              required
              placeholder="Login username *"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="password"
              type="password"
              required
              placeholder="Login password *"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="photoUrl"
              placeholder="Photo URL (paste image link)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="about"
              placeholder="About this staff member"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm sm:col-span-2"
            />
            {type === "reception" && <input type="hidden" name="canReceptionBilling" value="on" />}
            {type === "other" && (
              <label className="text-sm flex items-center gap-2 py-1">
                <input type="checkbox" name="canReceptionBilling" className="w-4 h-4" />
                <span>Reception + Billing access</span>
              </label>
            )}
            <label className="text-sm flex items-center gap-2 py-1">
              <input type="checkbox" name="showOnHome" className="w-4 h-4" />
              <span>Show on home page (requires photo URL)</span>
            </label>
          </>
        )}
      </div>

      <button className="w-full sm:w-auto bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
        {type === "main-doctor"
          ? "Save Main Doctor"
          : type === "doctor"
            ? "Save Doctor"
            : type === "reception"
              ? "Save Reception Staff"
              : "Save Staff Member"}
      </button>
    </form>
  );
}
