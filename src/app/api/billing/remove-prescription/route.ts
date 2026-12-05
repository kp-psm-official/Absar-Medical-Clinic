import { apiRoute } from "@/lib/api-route";
import { removePrescriptionItem } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => removePrescriptionItem(form));
