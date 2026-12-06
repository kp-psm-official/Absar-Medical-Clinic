import { apiRoute } from "@/lib/api-route";
import { removePrescriptionItem } from "@/lib/handlers";

export const POST = apiRoute(["BILLING_COLLECT", "PRESCRIPTION_WRITE"], async (form, _req, staff) => removePrescriptionItem(form, staff));
