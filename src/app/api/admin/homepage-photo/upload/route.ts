import { apiRoute } from "@/lib/api-route";
import { uploadHomepagePhoto } from "@/lib/handlers";

// Admin-only: upload a homepage hospital photo from the PC.
// The image is stored as a data URL in ClinicSetting
// "homepagePhotoUrl", replacing (deleting) the old photo.
export const POST = apiRoute("admin", async (form) => uploadHomepagePhoto(form));
