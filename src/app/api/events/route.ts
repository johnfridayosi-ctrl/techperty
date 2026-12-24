import { NextRequest, NextResponse } from "next/server";
import {
  getActiveEventFlyers,
  getAllEventFlyersAdmin,
  createEventFlyer,
  updateEventFlyer,
  toggleEventFlyerStatus,
  deleteEventFlyer,
  recordEventFlyerClick,
} from "@/actions/events";
import { apiErrorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "events-get", "api");
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "public";

    if (scope === "admin") {
      const data = await getAllEventFlyersAdmin();
      return NextResponse.json({ success: true, data });
    }

    const data = await getActiveEventFlyers();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("[API /api/events GET error]", error);
    return apiErrorResponse(error, "Failed to load events board");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action, ...payload } = body;

    const isTelemetry = action === "click";
    const rateLimited = enforceRateLimit(
      request,
      `events:${action || "post"}`,
      isTelemetry ? "api" : "admin"
    );
    if (rateLimited) return rateLimited;

    return withIdempotency(request, `events:${action || "unknown"}`, body, async () => {
      if (action === "create") {
        const created = await createEventFlyer(payload);
        return NextResponse.json({ success: true, data: created });
      }

      if (action === "update") {
        const updated = await updateEventFlyer(payload);
        return NextResponse.json({ success: true, data: updated });
      }

      if (action === "toggle") {
        const updated = await toggleEventFlyerStatus({ id: payload.id });
        return NextResponse.json({ success: true, data: updated });
      }

      if (action === "delete") {
        const res = await deleteEventFlyer({ id: payload.id });
        return NextResponse.json({ success: true, data: res });
      }

      if (action === "click") {
        const res = await recordEventFlyerClick({ id: payload.id });
        return NextResponse.json({ success: true, data: res });
      }

      return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
    });
  } catch (error: any) {
    console.error("[API /api/events POST error]", error);
    return apiErrorResponse(error, "Failed to process events board request");
  }
}
