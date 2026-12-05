import { apiRoute } from "@/lib/api-route";
import { addMedicineToVisit } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => addMedicineToVisit(form));
