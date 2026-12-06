import { apiRoute } from "@/lib/api-route";
import { addLabTest } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => addLabTest(form, staff));
