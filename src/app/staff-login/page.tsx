"use client";

import { useState } from "react";
import AmcLogo from "@/components/AmcLogo";
import RoleMuseMascot from "@/components/RoleMuseMascot";

// Clinic staff sign-in page. No header, no footer links and no other
// links on this page — only the login form and the developer credit
// (shown by SiteFooter on /staff-login). The logo is shown as a plain
// image, not a link.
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
      // Send each employee directly to their role-specific portal.
      window.location.href = data.redirectTo || (data.role === "DOCTOR" ? "/doctor" : "/dashboard");
    } catch {
      setError("Sign-in is unavailable right now. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6 sm:py-10 px-2">
      <div className="w-full max-w-5xl grid lg:grid-cols-[1.2fr_0.9fr] gap-6 items-center">
        <RoleMuseMascot portal="welcome" variant="welcome" />

        <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <span className="inline-flex justify-center" aria-label="Absar Medical Clinic">
              <AmcLogo className="w-[240px] sm:w-[270px] h-auto" />
            </span>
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

          <p className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
            Patients can book an appointment online from the clinic home page.
          </p>
        </div>
      </div>
    </div>
  );
}
