import { apiRoute } from "@/lib/api-route";
import { moveVisitToBilling } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => moveVisitToBilling(form));
