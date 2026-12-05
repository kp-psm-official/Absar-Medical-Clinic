import { apiRoute } from "@/lib/api-route";
import { createBill } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => createBill(form));
