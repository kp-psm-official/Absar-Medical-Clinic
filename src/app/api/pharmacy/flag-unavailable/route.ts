import { apiRoute } from "@/lib/api-route";
import { flagMedicineUnavailable } from "@/lib/handlers";

export const POST = apiRoute("PHARMACY_DISPENSE", async (form, _req, staff) => flagMedicineUnavailable(form, staff));
