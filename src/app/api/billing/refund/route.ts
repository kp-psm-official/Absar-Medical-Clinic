import { apiRoute } from "@/lib/api-route";
import { refundBillPayment } from "@/lib/handlers";

export const POST = apiRoute("BILLING_REFUND", async (form, _req, staff) => refundBillPayment(form, staff));
