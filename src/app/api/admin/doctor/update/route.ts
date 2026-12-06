import { apiRoute } from "@/lib/api-route";
import { updateDoctor } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => updateDoctor(form, staff));
