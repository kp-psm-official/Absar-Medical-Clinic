import { apiRoute } from "@/lib/api-route";
import { saveLabResult } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => saveLabResult(form));
