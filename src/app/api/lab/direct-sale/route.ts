import { apiRoute } from "@/lib/api-route";
import { directLabSale } from "@/lib/handlers";

export const POST = apiRoute("LAB_PROCESS", async (form, _req, staff) => directLabSale(form, staff));
