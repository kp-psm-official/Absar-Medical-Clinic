import { apiRoute } from "@/lib/api-route";
import { saveDirectLabResult } from "@/lib/handlers";

export const POST = apiRoute("LAB_PROCESS", async (form, _req, staff) => saveDirectLabResult(form, staff));
