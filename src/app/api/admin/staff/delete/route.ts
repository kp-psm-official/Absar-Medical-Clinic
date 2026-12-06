import { apiRoute } from "@/lib/api-route";
import { deleteStaff } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => deleteStaff(form, staff));
