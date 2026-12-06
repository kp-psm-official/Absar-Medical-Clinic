import { apiRoute } from "@/lib/api-route";
import { verifyAndReleaseLabResult } from "@/lib/handlers";

export const POST = apiRoute("LAB_VERIFY", async (form, _req, staff) => verifyAndReleaseLabResult(form, staff));
