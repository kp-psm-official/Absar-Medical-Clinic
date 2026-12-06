import { apiRoute } from "@/lib/api-route";
import { uploadHomepagePhoto } from "@/lib/handlers";

export const POST = apiRoute("admin", async (form, _req, staff) => uploadHomepagePhoto(form, staff));
