import { apiRoute } from "@/lib/api-route";
import { deleteStaff } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form) => deleteStaff(form));
