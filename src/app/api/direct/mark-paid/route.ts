import { apiRoute } from "@/lib/api-route";
import { markDirectSalePaid } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => markDirectSalePaid(form));
