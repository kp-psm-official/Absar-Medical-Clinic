import { apiRoute } from "@/lib/api-route";
import { takePayment } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => takePayment(form));
