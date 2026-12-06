import { apiRoute } from "@/lib/api-route";
import { mergePatientsHandler } from "@/lib/handlers";

export const POST = apiRoute("PATIENT_REGISTER", (form, _req, staff) =>
  mergePatientsHandler(form, staff)
);
