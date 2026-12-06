import { apiRoute } from "@/lib/api-route";
import { finalizePrescriptionItem } from "@/lib/handlers";

export const POST = apiRoute("PRESCRIPTION_WRITE", async (form, _req, staff) => finalizePrescriptionItem(form, staff));
