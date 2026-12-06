import { apiRoute } from "@/lib/api-route";
import { removeDraftPrescriptionItem } from "@/lib/handlers";

export const POST = apiRoute("PRESCRIPTION_WRITE", async (form, _req, staff) => removeDraftPrescriptionItem(form, staff));
