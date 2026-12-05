import { apiRoute } from "@/lib/api-route";
import { updateSettings } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form) => updateSettings(form));
