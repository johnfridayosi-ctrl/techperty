import { NextRequest, NextResponse } from "next/server";
import { processSubscriptionRenewals } from "@/lib/paystack";
import { authorizeCronRequest } from "@/lib/cron-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "cron-renewals", "admin");
    if (rateLimited) return rateLimited;

    const unauthorized = await authorizeCronRequest(req);
    if (unauthorized) return unauthorized;

    const results = await processSubscriptionRenewals();
    return NextResponse.json({
      success: true,
      message: "Subscription renewals processed successfully.",
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("[Cron Renewals] Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to process renewals" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
