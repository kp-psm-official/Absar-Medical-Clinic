import { apiRoute } from "@/lib/api-route";
import { updateLabTest } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => updateLabTest(form, staff));
