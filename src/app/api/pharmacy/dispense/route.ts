import { apiRoute } from "@/lib/api-route";
import { dispenseMedicines } from "@/lib/handlers";

export const POST = apiRoute("PHARMACY_DISPENSE", async (form, _req, staff) => dispenseMedicines(form, staff));
