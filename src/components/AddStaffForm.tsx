"use client";

import { useState } from "react";
import StaffPhotoUploader from "@/components/StaffPhotoUploader";

type StaffFormType = "reception" | "lab" | "main-doctor" | "doctor" | "pharmacy" | "other";

// Admin portal form to add any staff member or doctor with dedicated buttons for:
// Reception, Laboratory, Doctor (Main), Doctor, Pharmacy, and Other.
export default function AddStaffForm({
  mainDoctors,
}: {
  mainDoctors: { id: number; name: string }[];
}) {
  const [type, setType] = useState<StaffFormType>("reception");
  const isDoctor = type === "main-doctor" || type === "doctor";
  const mainFull = mainDoctors.length >= 2;

  const buttons: { id: StaffFormType; label: string; disabled?: boolean }[] = [
    { id: "reception", label: "+ Add Reception" },
    { id: "lab", label: "+ Add Laboratory" },
    { id: "main-doctor", label: `+ Add Doctor (Main) (${mainDoctors.length}/2)`, disabled: mainFull },
    { id: "doctor", label: "+ Add Doctor" },
    { id: "pharmacy", label: "+ Add Pharmacy" },
    { id: "other", label: "+ Add Other" },
  ];

  const fixedRole =
    type === "reception"
      ? "RECEPTIONIST"
      : type === "lab"
        ? "LAB"
        : type === "pharmacy"
          ? "PHARMACIST"
          : "";

  const defaultDepartment =
    type === "reception"
      ? "Reception"
      : type === "lab"
        ? "Laboratory"
        : type === "pharmacy"
          ? "Pharmacy"
          : "";

  const submitLabel =
    type === "reception"
      ? "Add Reception Staff"
      : type === "lab"
        ? "Add Laboratory Staff"
        : type === "main-doctor"
          ? "Add Main Doctor"
          : type === "doctor"
            ? "Add Doctor"
            : type === "pharmacy"
              ? "Add Pharmacy Staff"
              : "Add Other Staff";

  return (
    <form
      id="add-staff"
      action={isDoctor ? "/api/admin/doctor/add" : "/api/admin/staff/add"}
      method="post"
      className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4 scroll-mt-24"
    >
      <div className="space-y-1">
        <h2 className="font-bold text-lg text-amc-navy">Add Staff &amp; Doctors</h2>
        <p className="text-sm text-slate-600">
          Select the staff button for the role you want to create: Reception, Laboratory, Doctor (Main), Doctor, Pharmacy, or Other.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {buttons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            disabled={btn.disabled}
            onClick={() => setType(btn.id)}
            className={`px-3 py-2.5 rounded-lg text-xs sm:text-sm font-bold border text-center transition ${
              type === btn.id
                ? "bg-amc-green text-white border-amc-green shadow-sm"
                : "bg-slate-50 text-amc-navy border-slate-300 hover:bg-slate-100"
            } disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            {btn.label}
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

      <div key={type} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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
            <StaffPhotoUploader name="photoUrl" kind="doctor" />
            <input
              name="about"
              placeholder="About this doctor"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="loginUsername"
              placeholder="Doctor login username (optional)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              name="loginPassword"
              type="password"
              placeholder="Doctor login password (optional)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            />
            <p className="text-xs text-slate-500 sm:col-span-2 md:col-span-3">
              Set a username and password so this doctor can sign in at Staff Login and open the Doctor portal with their own account. Leave both blank to add the doctor without a login — Admin can set it later in the Doctors list below.
            </p>
            <input type="hidden" name="mainDoctor" value={type === "main-doctor" ? "on" : ""} />
            <label className="text-sm flex items-center gap-2 py-1 sm:col-span-2 md:col-span-3">
              <input type="checkbox" name="showOnHome" className="w-4 h-4" />
              <span>Show on home page (requires photo URL)</span>
            </label>
          </>
        ) : (
          <>
            {type === "other" ? (
              <select name="role" defaultValue="NURSE" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white">
                <option value="NURSE">Nurse</option>
                <option value="ACCOUNTANT">Accountant</option>
                <option value="ADMIN">Super Administrator</option>
                <option value="OTHER">Other Staff</option>
              </select>
            ) : (
              <input type="hidden" name="role" value={fixedRole} />
            )}
            <input
              name="department"
              defaultValue={defaultDepartment}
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
            <StaffPhotoUploader name="photoUrl" kind="staff" />
            <input
              name="about"
              placeholder="About this staff member"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm sm:col-span-2"
            />
            {type === "reception" ? (
              <input type="hidden" name="canReceptionBilling" value="on" />
            ) : (
              <label className="text-sm flex items-center gap-2 py-1">
                <input type="checkbox" name="canReceptionBilling" className="w-4 h-4" />
                <span>Reception + Billing access</span>
              </label>
            )}
            {type === "lab" && (
              <label className="text-sm flex items-center gap-2 py-1">
                <input type="checkbox" name="canVerifyLab" className="w-4 h-4" />
                <span>Authorized to verify &amp; release lab results</span>
              </label>
            )}
            <label className="text-sm flex items-center gap-2 py-1">
              <input type="checkbox" name="showOnHome" className="w-4 h-4" />
              <span>Show on home page (requires photo URL)</span>
            </label>
          </>
        )}
      </div>

      <button className="w-full sm:w-auto bg-amc-navy text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
        {submitLabel}
      </button>
    </form>
  );
}
