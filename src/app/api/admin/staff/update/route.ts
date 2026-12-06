import { apiRoute } from "@/lib/api-route";
import { updateStaff } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => updateStaff(form, staff));
