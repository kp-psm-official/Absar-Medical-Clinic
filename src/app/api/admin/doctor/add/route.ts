import { apiRoute } from "@/lib/api-route";
import { addDoctor } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => addDoctor(form, staff));
