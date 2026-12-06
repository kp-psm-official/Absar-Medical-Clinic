import { apiRoute } from "@/lib/api-route";
import { addMedicine } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => addMedicine(form, staff));
