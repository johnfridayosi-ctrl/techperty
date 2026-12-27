import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME } from "@shared/const";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";
import {
  adminAssignChiefSeatAction,
  adminGetChiefsManagementAction,
  adminReviewChiefInterestAction,
  getChiefsCouncilOverviewAction,
  initializeChiefSeatDonationAction,
  submitChiefSeatInterestAction,
  verifyChiefSeatPaymentAction,
} from "@/actions/chiefs";

function resolveToken(req: NextRequest, body?: any): string | undefined {
  const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return body?.clientToken || cookieToken || authHeader;
}

export async function GET(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "chiefs-get", "api");
    if (rateLimited) return rateLimited;

    const clientToken = resolveToken(req);
    const data = await getChiefsCouncilOverviewAction(clientToken);
    return NextResponse.json(data, { status: (data as any)?.restricted ? 403 : 200 });
  } catch (err: any) {
    console.error("[API Chiefs GET Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load Council of 12 Chiefs." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "chiefs-post", "payment");
    if (rateLimited) return rateLimited;

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "overview");
    const clientToken = resolveToken(req, body);

    return withIdempotency(req, `chiefs:${action}`, body, async () => {

    if (action === "express_interest") {
      const res = await submitChiefSeatInterestAction({
        seatNumber: Number(body.seatNumber),
        pledgeStatement: body.pledgeStatement,
        motivationNote: body.motivationNote,
        clientToken,
      });
      return NextResponse.json(res, { status: res.success ? 200 : res.needLogin ? 401 : 400 });
    }

    if (action === "initialize") {
      const host = req.headers.get("host") || "techperty.roxtech.org";
      const protocol =
        req.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
      const origin = `${protocol}://${host}`;
      const callbackUrl = body.callbackUrl || `${origin}/workspace?tab=chiefs`;

      const res = await initializeChiefSeatDonationAction({
        seatNumber: Number(body.seatNumber),
        pledgeStatement: body.pledgeStatement,
        callbackUrl,
        clientToken,
      });

      return NextResponse.json(res, { status: res.success ? 200 : res.needLogin ? 401 : 400 });
    }

    if (action === "verify") {
      const res = await verifyChiefSeatPaymentAction({
        reference: String(body.reference || ""),
        clientToken,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "admin_overview") {
      const res = await adminGetChiefsManagementAction(clientToken);
      return NextResponse.json(res, { status: res.success ? 200 : 403 });
    }

    if (action === "admin_review") {
      const res = await adminReviewChiefInterestAction({
        interestId: Number(body.interestId),
        decision: body.decision === "rejected" ? "rejected" : "approved",
        adminNotes: body.adminNotes,
        clientToken,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "admin_assign") {
      const res = await adminAssignChiefSeatAction({
        seatNumber: Number(body.seatNumber),
        memberEmail: String(body.memberEmail || ""),
        pledgeStatement: body.pledgeStatement,
        clientToken,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    const overview = await getChiefsCouncilOverviewAction(clientToken);
    return NextResponse.json(overview, { status: (overview as any)?.restricted ? 403 : 200 });
    });
  } catch (err: any) {
    console.error("[API Chiefs POST Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Council of 12 Chiefs request failed." },
      { status: 500 }
    );
  }
}
