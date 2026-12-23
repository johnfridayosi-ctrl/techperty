import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminUser } from "@/lib/session";
import { COOKIE_NAME } from "@shared/const";

/**
 * Protects scheduled cron routes with either a shared CRON_SECRET Bearer token
 * (timing-safe comparison) or an authenticated Admin session. Fails closed if
 * CRON_SECRET is not configured and no admin session is present.
 */
export async function authorizeCronRequest(req: NextRequest): Promise<NextResponse | null> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (cronSecret && authHeader) {
    const a = Buffer.from(authHeader);
    const b = Buffer.from(cronSecret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return null;
    }
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  // Allow authenticated admin to trigger manually
  const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
  const user = await getCurrentUser(cookieToken || authHeader);
  if (user && isAdminUser(user)) {
    return null;
  }

  return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
}
