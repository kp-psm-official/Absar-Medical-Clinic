import { apiRoute } from "@/lib/api-route";
import { updateBillDiscount } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => updateBillDiscount(form));
