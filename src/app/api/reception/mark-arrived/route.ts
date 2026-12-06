import { apiRoute } from "@/lib/api-route";
import { markAppointmentArrived } from "@/lib/handlers";

export const POST = apiRoute("APPOINTMENT_MANAGE", async (form, _req, staff) => markAppointmentArrived(form, staff));
