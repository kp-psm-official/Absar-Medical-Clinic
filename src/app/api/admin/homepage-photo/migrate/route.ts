import { apiRoute } from "@/lib/api-route";
import { migrateHomepagePhotoToB2 } from "@/lib/handlers";

// Admin-only: move the current homepage photo out of the database
// and into Backblaze B2 storage. Used once, after B2 is set up,
// when the stored homepage photo is still a data URL.
export const POST = apiRoute("admin", async () => migrateHomepagePhotoToB2());
