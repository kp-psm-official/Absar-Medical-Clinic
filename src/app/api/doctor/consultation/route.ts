import { apiRoute } from "@/lib/api-route";
import { saveConsultation } from "@/lib/handlers";

export const POST = apiRoute("CONSULTATION_WRITE", async (form, _req, staff) => saveConsultation(form, staff));
