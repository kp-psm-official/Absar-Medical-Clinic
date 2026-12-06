import { apiRoute } from "@/lib/api-route";
import { markNotificationRead } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => markNotificationRead(form));
