import { apiRoute } from "@/lib/api-route";
import { registerPatient } from "@/lib/handlers";

export const POST = apiRoute("PATIENT_REGISTER", async (form, _req, staff) => registerPatient(form, staff));
