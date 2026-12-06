"use client";

import { useState } from "react";
import { isSameIdentityPatient, normalizePhone } from "@/lib/patient-normalize";

type Patient = {
  id: number;
  name: string;
  fatherName: string;
  cnic: string;
  phone: string;
  address: string;
  age: number;
  gender: string;
  dob?: string;
  emergencyContact?: string;
  allergies?: string;
  medicalHistory?: string;
};

// Register-new-patient form with live normalized duplicate prevention.
// Normalizes CNIC digits, +92/03 phone formatting, and case/space-insensitive names
// so duplicate patients (e.g. "SYED ABDUR RAHMAN" vs "Syed Abdur Rahman") are caught
// immediately before creation and routed to the existing patient record.
export default function PatientRegisterForm({ action }: { action: string }) {
  const [fields, setFields] = useState({
    name: "",
    fatherName: "",
    cnic: "",
    phone: "",
    address: "",
    age: "",
    gender: "Male",
    dob: "",
    emergencyContact: "",
    allergies: "",
    medicalHistory: "",
  });
  const [suggestions, setSuggestions] = useState<Patient[]>([]);
  const [activeField, setActiveField] = useState("");
  const [exactMatch, setExactMatch] = useState<Patient | null>(null);
  const [phoneMatches, setPhoneMatches] = useState<Patient[]>([]);

  async function checkMatches(next: typeof fields, changedField: string) {
    const val = next[changedField as keyof typeof fields] || "";
    const query = val.trim();
    if (query.length < 2 && normalizePhone(next.phone).length < 7) {
      setSuggestions([]);
      setExactMatch(null);
      setPhoneMatches([]);
      return;
    }

    const searchQ = query.length >= 2 ? query : normalizePhone(next.phone);
    try {
      const res = await fetch(`/api/patients?q=${encodeURIComponent(searchQ)}`);
      if (!res.ok) return;
      const list: Patient[] = await res.json();
      setSuggestions(query.length >= 2 ? list : []);

      // Also check normalized phone / CNIC specifically when phone or name changed
      let pool = list;
      const normPhone = normalizePhone(next.phone);
      if (normPhone.length >= 7 && changedField !== "phone") {
        const resPhone = await fetch(`/api/patients?q=${encodeURIComponent(normPhone)}`);
        if (resPhone.ok) {
          const phoneList: Patient[] = await resPhone.json();
          const byId = new Map<number, Patient>();
          for (const p of [...list, ...phoneList]) byId.set(p.id, p);
          pool = Array.from(byId.values());
        }
      }

      const exact = pool.find((p) => isSameIdentityPatient(p, next)) || null;
      setExactMatch(exact);

      const samePhoneDifferentName =
        !exact && normPhone.length >= 7
          ? pool.filter((p) => normalizePhone(p.phone) === normPhone)
          : [];
      setPhoneMatches(samePhoneDifferentName);
    } catch {
      /* offline / slow - server still enforces duplicate prevention */
    }
  }

  async function onType(field: keyof typeof fields, value: string) {
    const next = { ...fields, [field]: value };
    setFields(next);
    setActiveField(field);
    await checkMatches(next, field);
  }

  function pick(p: Patient) {
    setFields({
      name: p.name,
      fatherName: p.fatherName,
      cnic: p.cnic,
      phone: p.phone,
      address: p.address,
      age: String(p.age || ""),
      gender: p.gender || "Male",
      dob: p.dob || "",
      emergencyContact: p.emergencyContact || "",
      allergies: p.allergies || "",
      medicalHistory: p.medicalHistory || "",
    });
    setSuggestions([]);
    setExactMatch(p);
    setPhoneMatches([]);
  }

  const inputCls = "w-full border rounded p-2 text-sm";
  return (
    <form action={action} method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
      <h2 className="font-bold text-amc-navy">1. Register new patient</h2>
      <p className="text-xs text-slate-500">
        Duplicate detection checks normalized CNIC, phone format (+92/03), and case-insensitive name automatically.
      </p>

      {exactMatch && (
        <div className="bg-amber-100 border border-amber-300 text-amber-950 p-3 rounded-lg text-xs space-y-1.5">
          <div className="font-bold">
            Duplicate prevented: #{exactMatch.id} {exactMatch.name} ({exactMatch.phone}
            {exactMatch.cnic ? ` · CNIC ${exactMatch.cnic}` : ""}) is already registered.
          </div>
          <a
            href={`/reception?patient=${exactMatch.id}`}
            className="inline-block bg-amc-navy text-white px-3 py-1 rounded font-bold hover:bg-amc-dark transition"
          >
            Select #{exactMatch.id} {exactMatch.name} for Visit Check-In &rarr;
          </a>
        </div>
      )}

      {!exactMatch && phoneMatches.length > 0 && (
        <div className="bg-sky-50 border border-sky-200 text-sky-950 p-2.5 rounded-lg text-xs space-y-1">
          <div className="font-semibold">
            This phone number already has registered patient(s):
          </div>
          {phoneMatches.slice(0, 3).map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2">
              <span>
                #{p.id} <b>{p.name}</b> ({p.phone})
              </span>
              <a href={`/reception?patient=${p.id}`} className="text-amc-dark font-bold underline">
                Use #{p.id}
              </a>
            </div>
          ))}
          <div className="text-slate-600">
            If this is a different family member sharing the phone, you can still register them below.
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-2">
        <input name="name" required placeholder="Full name *" value={fields.name} onChange={(e) => onType("name", e.target.value)} onFocus={() => setActiveField("name")} className={inputCls} />
        <input name="fatherName" placeholder="Father / Guardian name" value={fields.fatherName} onChange={(e) => onType("fatherName", e.target.value)} onFocus={() => setActiveField("fatherName")} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input name="cnic" placeholder="CNIC e.g. 16101-1234567-1" value={fields.cnic} onChange={(e) => onType("cnic", e.target.value)} onFocus={() => setActiveField("cnic")} className={inputCls} />
        <input name="phone" required placeholder="Phone * e.g. 03xx-xxxxxxx" value={fields.phone} onChange={(e) => onType("phone", e.target.value)} onFocus={() => setActiveField("phone")} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <input name="age" type="number" min={0} placeholder="Age" value={fields.age} onChange={(e) => setFields({ ...fields, age: e.target.value })} className={inputCls} />
        <select name="gender" value={fields.gender} onChange={(e) => setFields({ ...fields, gender: e.target.value })} className={inputCls}>
          <option>Male</option>
          <option>Female</option>
          <option>Other</option>
        </select>
        <input name="dob" type="date" title="Date of birth (optional)" value={fields.dob} onChange={(e) => setFields({ ...fields, dob: e.target.value })} className={inputCls} />
        <input name="emergencyContact" placeholder="Emergency contact" value={fields.emergencyContact} onChange={(e) => setFields({ ...fields, emergencyContact: e.target.value })} className={inputCls} />
      </div>
      <input name="address" placeholder="Address / Village" value={fields.address} onChange={(e) => onType("address", e.target.value)} onFocus={() => setActiveField("address")} className={inputCls} />
      <div className="grid sm:grid-cols-2 gap-2">
        <input name="allergies" placeholder="Known allergies (optional)" value={fields.allergies} onChange={(e) => setFields({ ...fields, allergies: e.target.value })} className={inputCls} />
        <input name="medicalHistory" placeholder="Chronic / past conditions (optional)" value={fields.medicalHistory} onChange={(e) => setFields({ ...fields, medicalHistory: e.target.value })} className={inputCls} />
      </div>
      {suggestions.length > 0 && (
        <div className="border rounded-lg divide-y bg-white shadow">
          <div className="text-xs text-slate-500 px-2 py-1">
            Matching patients — tap to inspect (typed in: {activeField || "name"})
          </div>
          {suggestions.map((p) => (
            <button key={p.id} type="button" onClick={() => pick(p)} className="w-full text-left px-2 py-2 hover:bg-emerald-50 text-sm">
              <b>#{p.id} {p.name}</b> — {p.fatherName} · {p.phone} {p.cnic ? `· CNIC ${p.cnic}` : ""} {p.address ? `· ${p.address}` : ""}
            </button>
          ))}
        </div>
      )}
      <button
        disabled={Boolean(exactMatch)}
        className={`px-4 py-2 rounded-lg font-bold w-full transition ${
          exactMatch
            ? "bg-slate-300 text-slate-600 cursor-not-allowed"
            : "bg-amc-green text-white hover:bg-amc-dark"
        }`}
      >
        {exactMatch ? "Already Registered — Use Existing Patient Above" : "Register patient"}
      </button>
    </form>
  );
}
