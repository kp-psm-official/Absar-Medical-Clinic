"use client";

import { useState } from "react";

// One clear "Add a staff member" form for the Admin portal.
// The admin picks the type first, and only the fields that matter
// for that type are shown:
//
//   Main Doctor  — a doctor who sees ALL medicines and ALL lab tests.
//                  Exactly 2 main doctors: the option is disabled
//                  while both slots are taken (Admin must unmark one
//                  first, in the Doctors list below).
//   Doctor       — any other doctor, with department / speciality.
//   Reception    — reception staff (also gets Reception + Billing access).
//   Other Staff  — lab, pharmacy, nurse, etc.
//
// Doctors get name, department, qualification, fee, photo and about.
// They do not sign in — staff use the Doctor portal. Staff get a
// username and password for Staff Login, plus department, photo and
// about. Everything can be edited or removed in the lists below.
export default function AddStaffForm({
  mainDoctors,
}: {
  mainDoctors: { id: number; name: string }[];
}) {
  const [type, setType] = useState("doctor");
  const isDoctor = type === "main-doctor" || type === "doctor";
  const mainFull = mainDoctors.length >= 2;

  return (
    <form action={isDoctor ? "/api/admin/doctor/add" : "/api/admin/staff/add"} method="post" className="bg-white rounded-xl p-4 shadow space-y-3">
      <h2 className="font-bold text-lg">Add a staff member</h2>
      <p className="text-sm text-slate-600">Pick the type, fill in the details, and save. Doctors and staff appear on the home page only if Admin ticks “Show on home page” and adds a photo.</p>

      <label className="text-sm block">Type of staff member
        <select value={type} onChange={(e) => setType(e.target.value)} className="w-full border rounded p-2 mt-1">
          <option value="main-doctor" disabled={mainFull}>Main Doctor — sees all medicines &amp; tests {mainFull ? "(both slots already taken)" : `(${mainDoctors.length} of 2 slots used)`}</option>
          <option value="doctor">Doctor (other) — with department / speciality</option>
          <option value="reception">Reception staff</option>
          <option value="other">Other Staff — Lab, Pharmacy, Nurse, etc.</option>
        </select>
      </label>
      {type === "main-doctor" && (
        <p className="text-sm bg-emerald-50 text-emerald-900 p-2 rounded">Main doctors ({mainDoctors.length} of 2): {mainDoctors.map((d) => d.name).join(", ") || "none yet"}. A main doctor sees ALL medicines and ALL lab tests in the Doctor portal.</p>
      )}
      {type === "doctor" && mainDoctors.length > 0 && (
        <p className="text-xs text-slate-500">Current main doctors: {mainDoctors.map((d) => d.name).join(", ")}. To make this doctor a main doctor instead, unmark one of them in the Doctors list below first.</p>
      )}

      <div className="grid md:grid-cols-3 gap-2">
        <input name="name" required placeholder="Full name *" className="border rounded p-2" />
        {isDoctor ? (
          <>
            <input name="department" required placeholder="Department / Speciality * e.g. General Medicine" className="border rounded p-2" />
            <input name="fee" type="number" required placeholder="Consultation fee PKR *" className="border rounded p-2" />
            <input name="qualification" placeholder="Qualification e.g. MBBS, FCPS" className="border rounded p-2" />
            <input name="photoUrl" placeholder="Photo URL (paste an image link)" className="border rounded p-2" />
            <input name="about" placeholder="About this doctor" className="border rounded p-2" />
            <input type="hidden" name="mainDoctor" value={type === "main-doctor" ? "on" : ""} />
            <label className="text-sm flex items-center gap-2"><input type="checkbox" name="showOnHome" /> Show on home page (only with a photo)</label>
          </>
        ) : (
          <>
            {type === "other" ? (
              <select name="role" className="border rounded p-2">
                <option value="LAB">Lab Technician</option>
                <option value="PHARMACIST">Pharmacist</option>
                <option value="NURSE">Nurse</option>
                <option value="OTHER">Other Staff</option>
              </select>
            ) : (
              <input type="hidden" name="role" value="RECEPTIONIST" />
            )}
            <input name="department" placeholder="Department" className="border rounded p-2" />
            <input name="phone" placeholder="Phone" className="border rounded p-2" />
            <input name="username" placeholder="Login username *" className="border rounded p-2" />
            <input name="password" type="password" required placeholder="Login password *" className="border rounded p-2" />
            <input name="photoUrl" placeholder="Photo URL (paste an image link)" className="border rounded p-2" />
            <input name="about" placeholder="About this staff member" className="border rounded p-2 md:col-span-2" />
            {type === "reception" && <input type="hidden" name="canReceptionBilling" value="on" />}
            {type === "other" && <label className="text-sm flex items-center gap-2"><input type="checkbox" name="canReceptionBilling" /> Reception + Billing access</label>}
            <label className="text-sm flex items-center gap-2"><input type="checkbox" name="showOnHome" /> Show on home page (only with a photo)</label>
          </>
        )}
      </div>
      <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold">
        Add {type === "main-doctor" ? "Main Doctor" : type === "doctor" ? "Doctor" : type === "reception" ? "Reception Staff" : "Staff Member"}
      </button>
    </form>
  );
}
