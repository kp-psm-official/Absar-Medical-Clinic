import { apiRoute } from "@/lib/api-route";
import { migrateHomepagePhotoToB2 } from "@/lib/handlers";

export const POST = apiRoute("admin", async (_form, _req, staff) => migrateHomepagePhotoToB2(staff));
