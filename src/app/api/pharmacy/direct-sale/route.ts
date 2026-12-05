import { apiRoute } from "@/lib/api-route";
import { directPharmacySale } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => directPharmacySale(form));
