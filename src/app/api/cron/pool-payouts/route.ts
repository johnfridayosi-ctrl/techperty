import { NextRequest, NextResponse } from "next/server";
import { processMaturedCommunityPoolPayoutsAction } from "@/actions/community-pool";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (cronSecret) {
      const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
      if (auth !== cronSecret) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }
    }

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
