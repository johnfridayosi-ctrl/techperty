import { NextRequest, NextResponse } from "next/server";
import { claimDailyLoginAction, claimStreakBonusAction, claimMissionAction } from "@/actions/rewards";
import { COOKIE_NAME } from "@shared/const";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "rewards-post", "api");
    if (rateLimited) return rateLimited;

    const body = await req.json().catch(() => ({}));
    const { action, milestone, missionId, clientToken } = body;

    return withIdempotency(req, `rewards:${action || "unknown"}`, body, async () => {

    // Extract authorization token from multiple layers (Body, Header, Cookie)
    let token = clientToken;
    const authHeader = req.headers.get("authorization");
    if (!token && authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      token = req.cookies.get(COOKIE_NAME)?.value;
    }

    if (action === "claimDailyLogin") {
      const result = await claimDailyLoginAction(token);
      return NextResponse.json(result);
    }

    if (action === "claimStreakBonus") {
      const parsedMilestone = Number(milestone) as 7 | 14 | 30;
      if (![7, 14, 30].includes(parsedMilestone)) {
        return NextResponse.json(
          { success: false, error: "Invalid streak milestone. Must be 7, 14, or 30." },
          { status: 400 }
        );
      }
      const result = await claimStreakBonusAction(parsedMilestone, token);
      return NextResponse.json(result);
    }

    if (action === "claimMission") {
      if (!missionId || typeof missionId !== "string") {
        return NextResponse.json(
          { success: false, error: "Invalid missionId." },
          { status: 400 }
        );
      }
      const result = await claimMissionAction(missionId, token);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { success: false, error: "Unsupported rewards action." },
      { status: 400 }
    );
    });
  } catch (error: any) {
    console.error("[API /api/rewards] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to process reward claim. Please try again.",
      },
      { status: 400 }
    );
  }
}
