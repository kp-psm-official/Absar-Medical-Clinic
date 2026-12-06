import { apiRoute } from "@/lib/api-route";
import { takePayment } from "@/lib/handlers";

export const POST = apiRoute("BILLING_COLLECT", async (form, _req, staff) => takePayment(form, staff));
