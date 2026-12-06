"use client";

import { useState } from "react";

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

// Register-new-patient form with live suggestions. Typing in ANY box
// (name, father name, CNIC, phone or address) suggests matching previous
// patients. Picking one fills the whole form. If a patient with the same
// CNIC or phone already exists, a warning is shown so Reception does not
// register the same patient twice.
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
  const [warning, setWarning] = useState("");

  async function onType(field: string, value: string) {
    const next = { ...fields, [field]: value };
    setFields(next);
    setActiveField(field);
    // Duplicate warning on exact CNIC / phone match.
    if ((field === "cnic" && value.trim()) || (field === "phone" && value.trim())) {
      try {
        const res = await fetch(`/api/patients?q=${encodeURIComponent(value.trim())}`);
        if (res.ok) {
          const list: Patient[] = await res.json();
          const dup = list.find(
            (p) =>
              (field === "cnic" && p.cnic && p.cnic === value.trim()) ||
              (field === "phone" && p.phone && p.phone === value.trim())
          );
          setWarning(
            dup
              ? `This ${field === "cnic" ? "CNIC" : "phone number"} already belongs to ${dup.name} (${dup.phone}${dup.cnic ? ", CNIC " + dup.cnic : ""}). Please use the existing patient instead of registering them again.`
              : ""
          );
        }
      } catch {
        /* offline / slow - ignore */
      }
    }
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`/api/patients?q=${encodeURIComponent(value.trim())}`);
      if (res.ok) {
        setSuggestions(await res.json());
      } else {
        setSuggestions([]);
      }
    } catch {
      setSuggestions([]);
    }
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
    setWarning(
      `This patient is already registered (${p.name}, ${p.phone}). Please use the existing patient in “Search patient / start a visit” instead of registering them again.`
    );
  }

  const inputCls = "w-full border rounded p-2 text-sm";
  return (
    <form action={action} method="post" className="bg-white rounded-xl p-4 shadow space-y-2">
      <h2 className="font-bold text-amc-navy">1. Register new patient</h2>
      <p className="text-xs text-slate-500">
        Start typing in any box — existing patients appear below to prevent duplicate records.
      </p>
      {warning && (
        <div className="bg-amber-100 text-amber-900 p-2 rounded text-sm font-semibold">
          {warning}
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-2">
        <input name="name" required placeholder="Full name *" value={fields.name} onChange={(e) => onType("name", e.target.value)} onFocus={() => setActiveField("name")} className={inputCls} />
        <input name="fatherName" placeholder="Father / Guardian name" value={fields.fatherName} onChange={(e) => onType("fatherName", e.target.value)} onFocus={() => setActiveField("fatherName")} className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input name="cnic" placeholder="CNIC e.g. 16101-1234567-1" value={fields.cnic} onChange={(e) => onType("cnic", e.target.value)} onFocus={() => setActiveField("cnic")} className={inputCls} />
        <input name="phone" required placeholder="Phone * e.g. 0312-1234567" value={fields.phone} onChange={(e) => onType("phone", e.target.value)} onFocus={() => setActiveField("phone")} className={inputCls} />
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
              <b>{p.name}</b> — {p.fatherName} · {p.phone} {p.cnic ? `· CNIC ${p.cnic}` : ""} {p.address ? `· ${p.address}` : ""}
            </button>
          ))}
        </div>
      )}
      <button className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold w-full hover:bg-amc-dark transition">
        Register patient
      </button>
    </form>
  );
}
