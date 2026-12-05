import { apiRoute } from "@/lib/api-route";
import { clearClinicData } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form) => clearClinicData(form));
