import Image from "next/image";
import Link from "next/link";
import { loginStaff } from "@/lib/actions";

export const dynamic = "force-dynamic";

// Staff login: a clean professional login form. Staff sign in with the
// username and password set for them by Admin in the Admin portal.
export default async function StaffLoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-100 p-6 md:p-8 space-y-5">
        <div className="text-center space-y-2">
          <span className="inline-flex bg-white rounded-xl p-2 shadow-sm">
            <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC logo" width={180} height={54} priority />
          </span>
          <h1 className="text-2xl font-extrabold text-amc-navy">Staff Login</h1>
          <p className="text-sm text-slate-600">
            Sign in with your staff username and password to access your portal.
            Your credentials are set by Admin. If you cannot sign in, please contact Admin.
          </p>
        </div>
        {searchParams.error === "wrong" && (
          <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-lg text-sm font-semibold">
            Incorrect username or password. Please try again or contact Admin.
          </div>
        )}
        <form action={loginStaff} className="space-y-4">
          <label className="block text-sm font-semibold text-amc-navy">
            Username
            <input
              name="username"
              required
              autoComplete="username"
              placeholder="Your staff username"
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
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2.5 font-normal"
            />
          </label>
          <button className="w-full bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">
            Sign In
          </button>
        </form>
        <p className="text-center text-xs text-slate-500">
          For patients: <Link href="/appointments" className="text-amc-dark font-bold hover:underline">Book Appointment Online</Link>
        </p>
      </div>
    </div>
  );
}
