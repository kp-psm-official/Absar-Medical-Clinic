import { apiRoute } from "@/lib/api-route";
import { deleteDoctor } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => deleteDoctor(form, staff));
