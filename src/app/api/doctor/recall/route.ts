import { apiRoute } from "@/lib/api-route";
import { createRecall } from "@/lib/handlers";

export const POST = apiRoute("RECALL_CREATE", async (form, _req, staff) => createRecall(form, staff));
