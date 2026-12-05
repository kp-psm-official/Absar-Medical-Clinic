import { apiRoute } from "@/lib/api-route";
import { startVisit } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => startVisit(form));
