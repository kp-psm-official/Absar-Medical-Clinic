import { apiRoute } from "@/lib/api-route";
import { deleteLabTest } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => deleteLabTest(form, staff));
