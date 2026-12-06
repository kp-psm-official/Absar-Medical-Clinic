import { apiRoute } from "@/lib/api-route";
import { updateMedicineStock } from "@/lib/handlers";

export const POST = apiRoute("PHARMACY_INVENTORY", async (form, _req, staff) => updateMedicineStock(form, staff));
