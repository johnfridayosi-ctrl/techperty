import { NextRequest, NextResponse } from "next/server";
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  togglePinAnnouncement,
} from "@/actions/announcements";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const announcements = await getAnnouncements();
    return NextResponse.json({ success: true, data: announcements });
  } catch (error: any) {
    console.error("[API /api/announcements GET error]", error);
    return apiErrorResponse(error, "Failed to load announcements");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action, ...payload } = body;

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
  } catch (error: any) {
    console.error("[API /api/announcements POST error]", error);
    return apiErrorResponse(error, "Failed to process announcement request");
  }
}
