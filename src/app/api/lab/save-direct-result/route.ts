import { apiRoute } from "@/lib/api-route";
import { saveDirectLabResult } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => saveDirectLabResult(form));
