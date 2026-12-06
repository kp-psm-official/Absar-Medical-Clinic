import { apiRoute } from "@/lib/api-route";
import { startVisit } from "@/lib/handlers";

export const POST = apiRoute("VISIT_CREATE", async (form, _req, staff) => startVisit(form, staff));
