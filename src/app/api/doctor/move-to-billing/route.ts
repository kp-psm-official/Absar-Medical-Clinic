import { apiRoute } from "@/lib/api-route";
import { moveVisitToBilling } from "@/lib/handlers";

export const POST = apiRoute("CONSULTATION_WRITE", async (form, _req, staff) => moveVisitToBilling(form, staff));
