"use client";

import { useState } from "react";
import StaffPhotoUploader from "@/components/StaffPhotoUploader";

type QuickRole = "" | "RECEPTIONIST" | "LAB" | "PHARMACIST" | "OTHER";

// Dedicated buttons inside the Staff section of Admin portal:
// Reception, Laboratory, Pharmacy, and Other (+ Doctors jump link).
export default function AdminStaffQuickAdd({ staffCount }: { staffCount: number }) {
  const [role, setRole] = useState<QuickRole>("");

  const roleButtons: { role: QuickRole; label: string }[] = [
    { role: "RECEPTIONIST", label: "+ Add Reception" },
    { role: "LAB", label: "+ Add Laboratory" },
    { role: "PHARMACIST", label: "+ Add Pharmacy" },
    { role: "OTHER", label: "+ Add Other" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-lg text-amc-navy">Staff ({staffCount})</h2>
          <p className="text-xs text-slate-500">Edit existing staff below or click a button to add new staff.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {roleButtons.map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => setRole((cur) => (cur === btn.role ? "" : btn.role))}
              className={`px-3 py-2 rounded-lg font-bold text-xs sm:text-sm transition ${
                role === btn.role
                  ? "bg-amc-navy text-white"
                  : "bg-amc-green text-white hover:bg-amc-dark"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {role && (
        <form
          key={role}
          action="/api/admin/staff/add"
          method="post"
          className="bg-[#F7FAF8] border border-emerald-200 rounded-xl p-4 space-y-3"
        >
          <div className="font-bold text-sm text-amc-navy">
            New {role === "RECEPTIONIST" ? "Reception" : role === "LAB" ? "Laboratory" : role === "PHARMACIST" ? "Pharmacy" : "Other"} Staff Account
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            <input name="name" required placeholder="Full name *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            {role === "OTHER" ? (
              <select name="role" defaultValue="NURSE" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="NURSE">Nurse</option>
                <option value="ACCOUNTANT">Accountant</option>
                <option value="ADMIN">Super Administrator</option>
                <option value="OTHER">Other Staff</option>
              </select>
            ) : (
              <input type="hidden" name="role" value={role} />
            )}
            <input
              name="department"
              defaultValue={role === "RECEPTIONIST" ? "Reception" : role === "LAB" ? "Laboratory" : role === "PHARMACIST" ? "Pharmacy" : ""}
              placeholder="Department"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            />
            <input name="phone" placeholder="Phone" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="username" required placeholder="Login username *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="password" type="password" required placeholder="Login password *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <StaffPhotoUploader name="photoUrl" kind="staff" />
            <input name="about" placeholder="About this staff member" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white sm:col-span-2" />
            {role === "RECEPTIONIST" ? (
              <input type="hidden" name="canReceptionBilling" value="on" />
            ) : (
              <label className="text-xs sm:text-sm flex items-center gap-2 py-1">
                <input type="checkbox" name="canReceptionBilling" className="w-4 h-4" />
                <span>Reception + Billing access</span>
              </label>
            )}
            {role === "LAB" && (
              <label className="text-xs sm:text-sm flex items-center gap-2 py-1">
                <input type="checkbox" name="canVerifyLab" className="w-4 h-4" />
                <span>Can verify lab results</span>
              </label>
            )}
            <label className="text-xs sm:text-sm flex items-center gap-2 py-1">
              <input type="checkbox" name="showOnHome" className="w-4 h-4" />
              <span>Show on home page</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
              Save Staff
            </button>
            <button
              type="button"
              onClick={() => setRole("")}
              className="border border-slate-300 bg-white text-slate-700 px-4 py-2 rounded-lg font-semibold text-sm hover:bg-slate-50 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
