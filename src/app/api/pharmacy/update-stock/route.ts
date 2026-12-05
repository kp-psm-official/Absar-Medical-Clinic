import { apiRoute } from "@/lib/api-route";
import { updateMedicineStock } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => updateMedicineStock(form));
