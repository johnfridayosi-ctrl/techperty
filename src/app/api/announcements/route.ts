import { NextRequest, NextResponse } from "next/server";
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  togglePinAnnouncement,
} from "@/actions/announcements";
import { apiErrorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "announcements-get", "api");
    if (rateLimited) return rateLimited;

    const announcements = await getAnnouncements();
    return NextResponse.json({ success: true, data: announcements });
  } catch (error: any) {
    console.error("[API /api/announcements GET error]", error);
    return apiErrorResponse(error, "Failed to load announcements");
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "announcements-post", "admin");
    if (rateLimited) return rateLimited;

    const body = await request.json().catch(() => ({}));
    const { action, ...payload } = body;

    return withIdempotency(request, `announcements:${action || "unknown"}`, body, async () => {
      if (action === "create") {
        const created = await createAnnouncement(payload);
        return NextResponse.json({ success: true, data: created });
      }

      if (action === "update") {
        const updated = await updateAnnouncement(payload);
        return NextResponse.json({ success: true, data: updated });
      }

      if (action === "delete") {
        const res = await deleteAnnouncement({ id: payload.id });
        return NextResponse.json({ success: true, data: res });
      }

      if (action === "togglePin") {
        const updated = await togglePinAnnouncement({ id: payload.id });
        return NextResponse.json({ success: true, data: updated });
      }

      return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
    });
  } catch (error: any) {
    console.error("[API /api/announcements POST error]", error);
    return apiErrorResponse(error, "Failed to process announcement request");
  }
}
