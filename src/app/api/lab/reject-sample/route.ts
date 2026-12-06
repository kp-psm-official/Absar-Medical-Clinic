import { apiRoute } from "@/lib/api-route";
import { rejectLabSample } from "@/lib/handlers";

export const POST = apiRoute("LAB_PROCESS", async (form, _req, staff) => rejectLabSample(form, staff));
