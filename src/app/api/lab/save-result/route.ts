import { apiRoute } from "@/lib/api-route";
import { saveLabResult } from "@/lib/handlers";

export const POST = apiRoute("LAB_PROCESS", async (form, _req, staff) => saveLabResult(form, staff));
