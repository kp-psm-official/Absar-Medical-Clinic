import { apiRoute } from "@/lib/api-route";
import { rescheduleAppointment } from "@/lib/handlers";

export const POST = apiRoute("APPOINTMENT_MANAGE", async (form, _req, staff) => rescheduleAppointment(form, staff));
