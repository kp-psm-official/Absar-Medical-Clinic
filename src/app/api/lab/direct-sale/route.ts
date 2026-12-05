import { apiRoute } from "@/lib/api-route";
import { directLabSale } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => directLabSale(form));
