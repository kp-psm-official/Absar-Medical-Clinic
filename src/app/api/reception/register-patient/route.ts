import { apiRoute } from "@/lib/api-route";
import { registerPatient } from "@/lib/handlers";

export const POST = apiRoute("staff", async (form) => registerPatient(form));
