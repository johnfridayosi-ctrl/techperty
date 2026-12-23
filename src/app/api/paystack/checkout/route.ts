import { NextRequest, NextResponse } from "next/server";
import { initializePaystack, verifyPaystack } from "@/actions/member";
import { getCurrentUser } from "@/lib/session";
import { COOKIE_NAME } from "@shared/const";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export async function POST(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "paystack-checkout", "payment");
    if (rateLimited) return rateLimited;

    const body = await req.json().catch(() => ({}));
    const { action = "initialize", planId, planSlug, billingPeriod = "monthly", callbackUrl, reference } = body;

    return withIdempotency(req, `paystack:${action}`, body, async () => {

    // Handle token from body, header, or cookies
    const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
    const authHeader = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const clientToken = body.clientToken || cookieToken || authHeader;

    if (action === "verify") {
      if (!reference) {
        return NextResponse.json({ success: false, error: "Missing transaction reference." }, { status: 400 });
      }
      const result = await verifyPaystack(reference);
      return NextResponse.json(result);
    }

    // Default: initialize checkout
    const user = await getCurrentUser(clientToken);
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          needLogin: true,
          error: "Please sign in to your account before upgrading your membership.",
        },
        { status: 401 }
      );
    }

    const host = req.headers.get("host") || "techperty.roxtech.org";
    const protocol = req.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
    const origin = `${protocol}://${host}`;
    const resolvedCallback = callbackUrl || `${origin}/workspace`;

    const result = await initializePaystack({
      planId: planId ? Number(planId) : undefined,
      planSlug: planSlug || (planId === 4 ? "lifetime" : planId === 3 ? "pro" : "standard"),
      billingPeriod: billingPeriod as "monthly" | "annual" | "lifetime",
      callbackUrl: resolvedCallback,
      clientToken,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result);
    });
  } catch (err: any) {
    console.error("[API Paystack Checkout Error]", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to initialize Paystack checkout. Please try again.",
      },
      { status: 500 }
    );
  }
}
