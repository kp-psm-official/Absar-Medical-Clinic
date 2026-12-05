"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

// Staff login: a clean professional login form. Staff sign in with the
// username and password set for them by Admin in the Admin portal.
export default function StaffLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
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
        setError(data.error || "Incorrect username or password. Please try again, or speak to the admin.");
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
    <div className="min-h-[70vh] flex items-center justify-center py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-100 p-6 md:p-8 space-y-5">
        <div className="text-center space-y-2">
          <span className="inline-flex bg-white rounded-xl p-2 shadow-sm">
            <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC logo" width={180} height={54} priority />
          </span>
          <h1 className="text-2xl font-extrabold text-amc-navy">Staff Login</h1>
          <p className="text-sm text-slate-600">
            Welcome back. Sign in with the username and password given to you by the clinic admin to open your staff portal. If you have trouble signing in, please speak to the admin.
          </p>
        </div>
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-lg text-sm font-semibold">{error}</div>
        )}
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-amc-navy">
            Username
            <input
              name="username"
              required
              autoComplete="username"
              placeholder="Your staff username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 font-normal"
            />
          </label>
          <label className="block text-sm font-semibold text-amc-navy">
            Password
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 font-normal"
            />
          </label>
          <button disabled={busy} className="w-full bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition disabled:opacity-60">
            {busy ? "Signing in…" : "Sign In"}
          </button>
        </form>
        <p className="text-center text-xs text-slate-500">
          For patients: <Link href="/appointments" className="text-amc-dark font-bold hover:underline">Book Appointment Online</Link>
        </p>
      </div>
    </div>
  );
}
