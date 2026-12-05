"use client";

import { useState } from "react";
import Link from "next/link";
import AmcLogo from "@/components/AmcLogo";

// Clinic staff sign-in page. Footer is stripped down to Developer credit only
// via SiteFooter.tsx when on /staff-login.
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
        setError(data.error || "Incorrect username or password. Please check with the clinic admin.");
        setBusy(false);
        return;
      }
      window.location.href = "/dashboard";
    } catch {
      setError("Sign-in is unavailable right now. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-6 sm:py-10 px-1">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex justify-center" aria-label="Absar Medical Clinic home">
            <AmcLogo className="w-[240px] sm:w-[290px] h-auto" />
          </Link>
          <h1 className="font-display text-2xl font-bold text-amc-navy pt-1">Staff Login</h1>
          <p className="text-sm text-slate-600">
            Sign in with the staff username and password set by Admin.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-lg text-sm font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-amc-navy">
            Username
            <input
              name="username"
              required
              autoComplete="username"
              placeholder="Staff username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green"
            />
          </label>

          <label className="block text-sm font-semibold text-amc-navy">
            Password
            <div className="relative mt-1">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 pr-16 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-amc-green"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-amc-navy py-1"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          <button
            disabled={busy}
            className="w-full bg-amc-green text-white px-4 py-3 rounded-lg font-bold text-sm hover:bg-amc-dark transition disabled:opacity-60"
          >
            {busy ? "Signing in\u2026" : "Sign In"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100 space-y-1.5">
          <p>
            Patients:{" "}
            <Link href="/appointments" className="text-amc-dark font-bold hover:underline">
              Book an appointment online
            </Link>
          </p>
          <p>
            <Link href="/" className="text-slate-600 font-semibold hover:text-amc-navy hover:underline">
              &larr; Back to Absar Medical Clinic Home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
