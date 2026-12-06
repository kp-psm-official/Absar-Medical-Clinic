import { apiRoute } from "@/lib/api-route";
import { collectLabSample } from "@/lib/handlers";

export const POST = apiRoute("LAB_PROCESS", async (form, _req, staff) => collectLabSample(form, staff));
