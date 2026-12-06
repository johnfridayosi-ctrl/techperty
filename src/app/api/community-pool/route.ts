import { NextRequest, NextResponse } from "next/server";
import {
  getCommunityPoolOverviewAction,
  initializeCommunityPoolContributionAction,
  verifyCommunityPoolPaymentAction,
} from "@/actions/community-pool";
import { COOKIE_NAME } from "@shared/const";

export const dynamic = "force-dynamic";

function extractToken(req: NextRequest, bodyToken?: string): string | undefined {
  if (bodyToken) return bodyToken;
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return req.cookies.get(COOKIE_NAME)?.value;
}

export async function GET(req: NextRequest) {
  try {
    const token = extractToken(req);
    const overview = await getCommunityPoolOverviewAction(token);
    return NextResponse.json(overview);
  } catch (err: any) {
    console.error("[API /api/community-pool GET] Error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load community pool overview." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { action = "initialize", amount, tenorMonths, callbackUrl, notes, reference, clientToken } = body;
    const token = extractToken(req, clientToken);

    if (action === "verify") {
      if (!reference) {
        return NextResponse.json({ success: false, error: "Missing transaction reference." }, { status: 400 });
      }
      const res = await verifyCommunityPoolPaymentAction({ reference, clientToken: token });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    const host = req.headers.get("host") || "techperty.roxtech.org";
    const protocol = req.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
    const origin = `${protocol}://${host}`;
    const resolvedCallback = callbackUrl || `${origin}/workspace?tab=opportunities&pool=1`;

    const res = await initializeCommunityPoolContributionAction({
      amount: Number(amount),
      tenorMonths: Number(tenorMonths),
      callbackUrl: resolvedCallback,
      notes,
      clientToken: token,
    });

    if (!res.success) {
      return NextResponse.json(res, { status: res.needLogin ? 401 : 400 });
    }

    return NextResponse.json(res);
  } catch (err: any) {
    console.error("[API /api/community-pool POST] Error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to process community pool request." },
      { status: 500 }
    );
  }
}
