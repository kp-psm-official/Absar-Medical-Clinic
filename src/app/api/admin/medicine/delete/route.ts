import { apiRoute } from "@/lib/api-route";
import { deleteMedicine } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form) => deleteMedicine(form));
