import { apiRoute } from "@/lib/api-route";
import { saveConsultation } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => saveConsultation(form));
