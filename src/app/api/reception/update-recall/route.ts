import { apiRoute } from "@/lib/api-route";
import { updateRecallStatus } from "@/lib/handlers";

export const POST = apiRoute("RECALL_MANAGE", async (form, _req, staff) => updateRecallStatus(form, staff));
