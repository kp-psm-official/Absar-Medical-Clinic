import { prisma } from "@/lib/prisma";
import { canAccessPortal, type StaffAuthRecord } from "@/lib/rbac";
import {
  BILLING_QUEUE_STATUSES,
  DOCTOR_QUEUE_STATUSES,
  LAB_QUEUE_STATUSES,
  PHARMACY_QUEUE_STATUSES,
} from "@/lib/workflow";

export interface TickerTaskItem {
  id: string;
  label: string;
  count: number;
  href: string;
  urgent?: boolean;
}

export async function getRemainingTaskTickerItems(
  staff: StaffAuthRecord
): Promise<TickerTaskItem[]> {
  const myDoctorId = staff.role === "DOCTOR" ? staff.doctorId : null;

  const [
    doctorWaiting,
    doctorReview,
    labToCollect,
    labAwaitingVerify,
    billingPending,
    directUnpaid,
    pharmacyPending,
    recallsOpen,
  ] = await Promise.all([
    prisma.visit.count({
      where: {
        status: { in: DOCTOR_QUEUE_STATUSES.filter((s) => s !== "RESULTS_RELEASED" && s !== "AWAITING_DOCTOR_REVIEW") },
        ...(myDoctorId ? { doctorId: myDoctorId } : {}),
      },
    }),
    prisma.visit.count({
      where: {
        status: { in: ["RESULTS_RELEASED", "AWAITING_DOCTOR_REVIEW"] },
        ...(myDoctorId ? { doctorId: myDoctorId } : {}),
      },
    }),
    prisma.labOrder.count({ where: { status: { in: ["PENDING", "ORDERED", "SAMPLE_COLLECTED", "PROCESSING"] } } }),
    prisma.labOrder.count({ where: { status: "AWAITING_VERIFICATION" } }),
    prisma.visit.count({ where: { status: { in: BILLING_QUEUE_STATUSES } } }),
    prisma.directSale.count({ where: { paid: false } }),
    prisma.visit.count({ where: { status: { in: PHARMACY_QUEUE_STATUSES } } }),
    prisma.patientRecall.count({ where: { status: { notIn: ["COMPLETED", "CANCELLED"] } } }),
  ]);

  const raw: { id: string; label: string; count: number; portal: Parameters<typeof canAccessPortal>[1]; href: string; urgent?: boolean }[] = [
    { id: "doc-wait", label: `${doctorWaiting} patient(s) waiting for Doctor`, count: doctorWaiting, portal: "doctor", href: "/doctor" },
    { id: "doc-rev", label: `${doctorReview} lab result(s) awaiting Doctor review`, count: doctorReview, portal: "doctor", href: "/doctor", urgent: doctorReview > 0 },
    { id: "lab-proc", label: `${labToCollect} lab test(s) awaiting collection / processing`, count: labToCollect, portal: "lab", href: "/lab" },
    { id: "lab-ver", label: `${labAwaitingVerify} lab result(s) awaiting verification`, count: labAwaitingVerify, portal: "lab", href: "/lab", urgent: labAwaitingVerify > 0 },
    { id: "bill-q", label: `${billingPending} visit bill(s) awaiting Reception payment`, count: billingPending, portal: "billing", href: "/billing" },
    { id: "dir-unpaid", label: `${directUnpaid} direct walk-in receipt(s) awaiting Reception payment`, count: directUnpaid, portal: "billing", href: "/billing", urgent: directUnpaid > 0 },
    { id: "pharm-q", label: `${pharmacyPending} paid prescription(s) ready at Pharmacy`, count: pharmacyPending, portal: "pharmacy", href: "/pharmacy" },
    { id: "recalls", label: `${recallsOpen} open patient recall(s) at Reception`, count: recallsOpen, portal: "reception", href: "/reception" },
  ];

  // Fallback for active lab count if individual order breakdown differs
  void LAB_QUEUE_STATUSES;

  return raw
    .filter((item) => item.count > 0)
    .map((item) => ({
      id: item.id,
      label: item.label,
      count: item.count,
      href: canAccessPortal(staff, item.portal) ? item.href : "/dashboard",
      urgent: item.urgent,
    }));
}
