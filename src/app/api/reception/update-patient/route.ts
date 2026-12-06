import { apiRoute } from "@/lib/api-route";
import { updatePatientDemographics } from "@/lib/handlers";

export const POST = apiRoute("PATIENT_REGISTER", async (form, _req, staff) => updatePatientDemographics(form, staff));
