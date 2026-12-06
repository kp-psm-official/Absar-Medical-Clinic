import { apiRoute } from "@/lib/api-route";
import { createBill } from "@/lib/handlers";

export const POST = apiRoute("BILLING_COLLECT", async (form, _req, staff) => createBill(form, staff));
