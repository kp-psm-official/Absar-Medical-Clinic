import { apiRoute } from "@/lib/api-route";
import { bookAppointment } from "@/lib/handlers";

export const POST = apiRoute("public", async (form) => bookAppointment(form));
