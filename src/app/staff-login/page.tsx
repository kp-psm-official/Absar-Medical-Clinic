"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

// Authorised clinic staff sign-in portal. Staff sign in using credentials
// issued by the Clinic Admin in the Admin portal.
export default function StaffLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || "Incorrect username or password. Please verify your credentials or ask the Clinic Admin.");
        setBusy(false);
        return;
      }
      window.location.href = "/dashboard";
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[72vh] flex items-center justify-center py-8">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-soft border border-slate-200/80 p-7 md:p-9 space-y-6">
        <div className="text-center space-y-2.5">
          <Link href="/" className="inline-flex bg-white rounded-xl p-1.5" aria-label="Absar Medical Clinic home">
            <Image src="/logo.png" alt="Absar Medical Clinic logo" width={180} height={54} priority />
          </Link>
          <p className="text-xs font-extrabold tracking-widest text-amc-green uppercase">Internal HMS Portal</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Staff Sign In</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Access Reception, Doctor, Laboratory, Billing, Pharmacy, and Admin portals with your staff credentials.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-900 p-3.5 rounded-xl text-sm font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-amc-navy">
            Staff username
            <input
              name="username"
              required
              autoComplete="username"
              placeholder="Enter your staff username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
            />
          </label>

          <label className="block text-sm font-semibold text-amc-navy">
            Password
            <div className="relative mt-1.5">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 pr-16 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green focus:border-amc-green"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-amc-navy"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          <button
            disabled={busy}
            className="w-full bg-amc-green text-white px-4 py-3 rounded-xl font-bold text-sm hover:bg-amc-dark transition shadow-sm disabled:opacity-60"
          >
            {busy ? "Signing in\u2026" : "Sign In to Clinic Portal"}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
          <p>Forgot your password? Ask the Clinic Admin to reset it in the Admin portal.</p>
          <p>
            Looking to visit as a patient?{" "}
            <Link href="/appointments" className="text-amc-dark font-bold hover:underline">
              Book an Appointment Online
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
