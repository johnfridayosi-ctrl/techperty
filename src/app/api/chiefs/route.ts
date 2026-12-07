import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME } from "@shared/const";
import {
  getChiefsCouncilOverviewAction,
  initializeChiefSeatDonationAction,
  verifyChiefSeatPaymentAction,
} from "@/actions/chiefs";

function resolveToken(req: NextRequest, body?: any): string | undefined {
  const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return body?.clientToken || cookieToken || authHeader;
}

export async function GET(req: NextRequest) {
  try {
    const clientToken = resolveToken(req);
    const data = await getChiefsCouncilOverviewAction(clientToken);
    return NextResponse.json(data);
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
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "overview");
    const clientToken = resolveToken(req, body);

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

    const overview = await getChiefsCouncilOverviewAction(clientToken);
    return NextResponse.json(overview);
  } catch (err: any) {
    console.error("[API Chiefs POST Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Council of 12 Chiefs request failed." },
      { status: 500 }
    );
  }
}
