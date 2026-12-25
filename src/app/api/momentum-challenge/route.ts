import { NextRequest, NextResponse } from "next/server";
import {
  getMomentumChallengeStateAction,
  submitMomentumMessageAction,
} from "@/actions/momentum-challenge";
import { apiErrorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";
import { COOKIE_NAME } from "@shared/const";

export const dynamic = "force-dynamic";

function extractToken(request: NextRequest): string | undefined {
  const cookieToken = request.cookies.get(COOKIE_NAME)?.value;
  const authHeader = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return cookieToken || authHeader || undefined;
}

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "momentum-get", "api");
    if (rateLimited) return rateLimited;

    const data = await getMomentumChallengeStateAction(extractToken(request));
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("[API /api/momentum-challenge GET error]", error);
    return apiErrorResponse(error, "Failed to load challenge state");
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "momentum-post", "api");
    if (rateLimited) return rateLimited;

    const body = await request.json().catch(() => ({}));
    const token = extractToken(request);

    return withIdempotency(
      request,
      `momentum:${body.actionType || "reply"}`,
      body,
      async () => {
        const data = await submitMomentumMessageAction({
          message: body.message,
          actionType: body.actionType,
          clientToken: token,
        });
        return NextResponse.json({ success: true, data });
      }
    );
  } catch (error: any) {
    console.error("[API /api/momentum-challenge POST error]", error);
    return apiErrorResponse(error, "Failed to process Momentum Coach response");
  }
}
