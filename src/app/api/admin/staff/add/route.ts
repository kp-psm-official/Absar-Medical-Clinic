import { apiRoute } from "@/lib/api-route";
import { addStaff } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form) => addStaff(form));
