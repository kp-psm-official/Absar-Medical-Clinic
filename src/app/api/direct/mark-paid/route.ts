import { apiRoute } from "@/lib/api-route";
import { markDirectSalePaid } from "@/lib/handlers";

export const POST = apiRoute("BILLING_COLLECT", async (form, _req, staff) => markDirectSalePaid(form, staff));
