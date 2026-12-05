import { apiRoute } from "@/lib/api-route";
import { logoutStaff } from "@/lib/handlers";

export const POST = apiRoute("public", async () => logoutStaff());
