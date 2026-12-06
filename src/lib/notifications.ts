import { prisma } from "@/lib/prisma";

export type DeptChannel = "RECEPTION" | "DOCTOR" | "LAB" | "PHARMACY" | "ADMIN";

export async function notifyDepartment(input: {
  fromDept: DeptChannel;
  toDept: DeptChannel;
  title: string;
  message: string;
  visitId?: number | null;
  patientId?: number | null;
  recallId?: number | null;
}): Promise<void> {
  try {
    await prisma.workflowNotification.create({
      data: {
        fromDept: input.fromDept,
        toDept: input.toDept,
        title: input.title,
        message: input.message,
        visitId: input.visitId ?? null,
        patientId: input.patientId ?? null,
        recallId: input.recallId ?? null,
      },
    });
  } catch (e) {
    console.error("Notification write error:", e);
  }
}
