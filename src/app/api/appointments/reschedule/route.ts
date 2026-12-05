import { apiRoute } from "@/lib/api-route";
import { rescheduleAppointment } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => rescheduleAppointment(form));
