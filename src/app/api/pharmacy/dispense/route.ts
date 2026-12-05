import { apiRoute } from "@/lib/api-route";
import { dispenseMedicines } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => dispenseMedicines(form));
