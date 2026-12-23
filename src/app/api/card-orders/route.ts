import { NextRequest, NextResponse } from "next/server";
import {
  getMemberCardOrders,
  getAllCardOrdersAdmin,
  initializeCardOrder,
  verifyCardOrderPayment,
  updateCardOrderStatusAdmin,
  deleteCardOrderAdmin,
} from "@/actions/card-orders";
import { apiErrorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "card-orders-get", "api");
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "member";

    if (scope === "admin") {
      const data = await getAllCardOrdersAdmin();
      return NextResponse.json({ success: true, data });
    }

    const data = await getMemberCardOrders();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("[API /api/card-orders GET error]", error);
    return apiErrorResponse(error, "Failed to load card orders");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action, ...payload } = body;

    const rateLimited = enforceRateLimit(
      request,
      `card-orders:${action || "post"}`,
      action === "initialize" || action === "verify" ? "payment" : "admin"
    );
    if (rateLimited) return rateLimited;

    return withIdempotency(request, `card-orders:${action || "unknown"}`, body, async () => {
      if (action === "initialize") {
        const res = await initializeCardOrder(payload);
        return NextResponse.json({ success: res.success, data: res, error: res.error }, { status: res.success ? 200 : 400 });
      }

      if (action === "verify") {
        const res = await verifyCardOrderPayment(payload.reference);
        return NextResponse.json({ success: res.success, data: res, error: res.message }, { status: res.success ? 200 : 400 });
      }

      if (action === "updateStatus") {
        const res = await updateCardOrderStatusAdmin(payload);
        return NextResponse.json({ success: res.success, data: res, error: res.error }, { status: res.success ? 200 : 400 });
      }

      if (action === "delete") {
        const res = await deleteCardOrderAdmin(payload.orderId);
        return NextResponse.json({ success: res.success, data: res, error: res.error }, { status: res.success ? 200 : 400 });
      }

      return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
    });
  } catch (error: any) {
    console.error("[API /api/card-orders POST error]", error);
    return apiErrorResponse(error, "Failed to process card order request");
  }
}
