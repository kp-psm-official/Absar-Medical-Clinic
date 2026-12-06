import { apiRoute } from "@/lib/api-route";
import { addMedicineToVisit } from "@/lib/handlers";

export const POST = apiRoute("PRESCRIPTION_WRITE", async (form, _req, staff) => addMedicineToVisit(form, staff));
