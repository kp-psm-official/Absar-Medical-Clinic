import { apiRoute } from "@/lib/api-route";
import { directPharmacySale } from "@/lib/handlers";

export const POST = apiRoute("PHARMACY_DISPENSE", async (form, _req, staff) => directPharmacySale(form, staff));
