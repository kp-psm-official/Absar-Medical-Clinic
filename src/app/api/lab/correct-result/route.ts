import { apiRoute } from "@/lib/api-route";
import { correctLabResult } from "@/lib/handlers";

export const POST = apiRoute("LAB_CORRECT", async (form, _req, staff) => correctLabResult(form, staff));
