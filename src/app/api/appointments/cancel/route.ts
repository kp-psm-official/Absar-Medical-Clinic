import { apiRoute } from "@/lib/api-route";
import { cancelAppointment } from "@/lib/handlers";

export const POST = apiRoute("public", async (form) => cancelAppointment(form));
