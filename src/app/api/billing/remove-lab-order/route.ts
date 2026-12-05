import { apiRoute } from "@/lib/api-route";
import { removeLabOrder } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => removeLabOrder(form));
