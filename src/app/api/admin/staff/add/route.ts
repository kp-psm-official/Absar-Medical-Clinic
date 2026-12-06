import { apiRoute } from "@/lib/api-route";
import { addStaff } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => addStaff(form, staff));
