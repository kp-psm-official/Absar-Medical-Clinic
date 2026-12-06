import { apiRoute } from "@/lib/api-route";
import { updateMedicine } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => updateMedicine(form, staff));
