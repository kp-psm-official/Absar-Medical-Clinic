import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/session";
export const dynamic = "force-dynamic";
// Setup is part of the Admin portal — Admin only. Other staff go to
// the Dashboard; signed-out visitors go to Staff Login.
export default function SetupPage() {
  const session = getStaffSession();
  if (!session) redirect("/staff-login");
  if (session.role !== "ADMIN") redirect("/dashboard");
  return (
    <div className="bg-white rounded-xl p-6 shadow space-y-3">
      <h1 className="text-2xl font-extrabold text-amc-navy">Setup — moved to Admin</h1>
      <p className="text-sm text-slate-600">Setup is now part of the Admin portal, where the admin can add, remove or edit staff, doctors, lab tests, medicines, prices and all fees.</p>
      <Link href="/admin" className="inline-block bg-amc-green text-white px-4 py-2 rounded-lg font-bold">Go to Admin portal</Link>
    </div>
  );
}
