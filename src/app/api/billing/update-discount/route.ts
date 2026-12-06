import { apiRoute } from "@/lib/api-route";
import { updateBillDiscount } from "@/lib/handlers";

export const POST = apiRoute("BILLING_COLLECT", async (form, _req, staff) => updateBillDiscount(form, staff));
