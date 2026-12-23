import { NextRequest, NextResponse } from "next/server";
import {
  getActiveAdverts,
  getAllAdvertsAdmin,
  createAdvert,
  updateAdvert,
  deleteAdvert,
  toggleAdvertStatus,
  recordAdvertClick,
  recordAdvertImpression,
} from "@/actions/adverts";
import { apiErrorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "adverts-get", "api");
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "public";

    if (scope === "admin") {
      const data = await getAllAdvertsAdmin();
      return NextResponse.json({ success: true, data });
    }

    const data = await getActiveAdverts();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("[API /api/adverts GET error]", error);
    return apiErrorResponse(error, "Failed to load adverts");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action, ...payload } = body;

    const isTelemetry = action === "click" || action === "impression";
    const rateLimited = enforceRateLimit(request, `adverts:${action || "post"}`, isTelemetry ? "api" : "admin");
    if (rateLimited) return rateLimited;

    return withIdempotency(request, `adverts:${action || "unknown"}`, body, async () => {
      if (action === "create") {
        const created = await createAdvert(payload);
        return NextResponse.json({ success: true, data: created });
      }

      if (action === "update") {
        const updated = await updateAdvert(payload);
        return NextResponse.json({ success: true, data: updated });
      }

      if (action === "delete") {
        const res = await deleteAdvert({ id: payload.id });
        return NextResponse.json({ success: true, data: res });
      }

      if (action === "toggle") {
        const updated = await toggleAdvertStatus({ id: payload.id });
        return NextResponse.json({ success: true, data: updated });
      }

      if (action === "click") {
        const res = await recordAdvertClick({ id: payload.id });
        return NextResponse.json({ success: true, data: res });
      }

      if (action === "impression") {
        const res = await recordAdvertImpression({ id: payload.id });
        return NextResponse.json({ success: true, data: res });
      }

      return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
    });
  } catch (error: any) {
    console.error("[API /api/adverts POST error]", error);
    return apiErrorResponse(error, "Failed to process advert request");
  }
}
