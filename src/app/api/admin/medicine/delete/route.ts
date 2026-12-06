import { apiRoute } from "@/lib/api-route";
import { deleteMedicine } from "@/lib/handlers";

export const POST = apiRoute("PHARMACY_INVENTORY", async (form, _req, staff) => deleteMedicine(form, staff));
