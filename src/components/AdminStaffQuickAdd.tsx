"use client";

import { useState } from "react";

// Dedicated "+ Add Staff" button and inline form inside the Staff section
// of the Admin portal so staff creation is always one tap away.
export default function AdminStaffQuickAdd({ staffCount }: { staffCount: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-lg text-amc-navy">Staff ({staffCount})</h2>
          <p className="text-xs text-slate-500">Edit existing accounts or add a new staff member.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition shrink-0"
        >
          {open ? "Close Add Staff" : "+ Add Staff"}
        </button>
      </div>

      {open && (
        <form
          action="/api/admin/staff/add"
          method="post"
          className="bg-[#F7FAF8] border border-emerald-200 rounded-xl p-4 space-y-3"
        >
          <div className="font-bold text-sm text-amc-navy">New Staff Account</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            <input name="name" required placeholder="Full name *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <select name="role" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
              <option value="RECEPTIONIST">Receptionist</option>
              <option value="LAB">Lab Technician</option>
              <option value="PHARMACIST">Pharmacist</option>
              <option value="NURSE">Nurse</option>
              <option value="ADMIN">Clinic Admin</option>
              <option value="OTHER">Other Staff</option>
            </select>
            <input name="department" placeholder="Department" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="phone" placeholder="Phone" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="username" required placeholder="Login username *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="password" type="password" required placeholder="Login password *" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="photoUrl" placeholder="Photo URL (optional)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <input name="about" placeholder="About this staff member" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white sm:col-span-2" />
            <label className="text-xs sm:text-sm flex items-center gap-2 py-1">
              <input type="checkbox" name="canReceptionBilling" className="w-4 h-4" />
              <span>Reception + Billing access</span>
            </label>
            <label className="text-xs sm:text-sm flex items-center gap-2 py-1">
              <input type="checkbox" name="showOnHome" className="w-4 h-4" />
              <span>Show on home page</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
              Save New Staff
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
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
