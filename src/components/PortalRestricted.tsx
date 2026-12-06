import Link from "next/link";
import HmsNav from "@/components/HmsNav";
import type { StaffAuthRecord } from "@/lib/rbac";

export default function PortalRestricted({
  staff,
  portalName,
  allowedRolesText,
}: {
  staff: StaffAuthRecord;
  portalName: string;
  allowedRolesText: string;
}) {
  return (
    <div className="space-y-4">
      <HmsNav staff={staff} />
      <div className="bg-white border border-red-200 rounded-xl p-6 space-y-2 shadow-sm">
        <h1 className="text-xl font-bold text-red-700">Access Restricted — {portalName}</h1>
        <p className="text-sm text-slate-600">
          Your role (<strong>{staff.role}</strong>) does not have permission to open {portalName}. Allowed: {allowedRolesText}.
        </p>
        <Link
          href="/dashboard"
          className="inline-block bg-amc-navy text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-amc-dark transition"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
