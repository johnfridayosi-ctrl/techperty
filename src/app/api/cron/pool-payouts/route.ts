import { NextRequest, NextResponse } from "next/server";
import { processMaturedCommunityPoolPayoutsAction } from "@/actions/community-pool";
import { authorizeCronRequest } from "@/lib/cron-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "cron-pool-payouts", "admin");
    if (rateLimited) return rateLimited;

    const unauthorized = await authorizeCronRequest(req);
    if (unauthorized) return unauthorized;

    const results = await processMaturedCommunityPoolPayoutsAction();
    return NextResponse.json({
      ...results,
      message: "Matured community pool auto-payouts processed.",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("[Cron Pool Payouts] Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to process community pool payouts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
