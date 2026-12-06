import { apiRoute } from "@/lib/api-route";
import { removeLabOrder } from "@/lib/handlers";

export const POST = apiRoute(["BILLING_COLLECT", "CONSULTATION_WRITE"], async (form, _req, staff) => removeLabOrder(form, staff));
