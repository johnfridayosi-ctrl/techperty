import { NextRequest, NextResponse } from "next/server";
import {
  getCommunityPoolOverviewAction,
  initializeCommunityPoolContributionAction,
  verifyCommunityPoolPaymentAction,
  resolveNigerianBankAccountAction,
  saveCommunityPoolPayoutAccountAction,
  adminGetCommunityPoolInvestorsAction,
  adminUpdatePoolContributionAction,
  adminExecutePoolPayoutAction,
  adminSetCommunityPoolStatusAction,
  processMaturedCommunityPoolPayoutsAction,
} from "@/actions/community-pool";
import { getCurrentUser } from "@/lib/session";
import { canAccessModule } from "@/lib/admin-constants";
import { COOKIE_NAME } from "@shared/const";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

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
    const rateLimited = enforceRateLimit(req, "community-pool-get", "api");
    if (rateLimited) return rateLimited;

    const token = extractToken(req);
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action") || "overview";

    if (action === "admin_list") {
      const res = await adminGetCommunityPoolInvestorsAction({
        status: searchParams.get("status") || "all",
        tenor: searchParams.get("tenor") || "all",
        search: searchParams.get("search") || "",
        clientToken: token,
      });
      return NextResponse.json(res);
    }

    const overview = await getCommunityPoolOverviewAction(token);
    return NextResponse.json(overview);
  } catch (err: any) {
    console.error("[API /api/community-pool GET] Error:", err);
    const isAuthErr = err?.message?.includes("Unauthorized") || err?.message?.includes("Access denied");
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load community pool overview." },
      { status: isAuthErr ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(req, "community-pool-post", "payment");
    if (rateLimited) return rateLimited;

    const body = await req.json().catch(() => ({}));
    const { action = "initialize", amount, tenorMonths, callbackUrl, notes, reference, clientToken } = body;
    const token = extractToken(req, clientToken);

    return withIdempotency(req, `community-pool:${action}`, body, async () => {

    if (action === "resolve_account") {
      const res = await resolveNigerianBankAccountAction({
        bankCode: body.bankCode,
        accountNumber: body.accountNumber,
        clientToken: token,
      });
      return NextResponse.json(res, { status: res.success ? 200 : res.needLogin ? 401 : 400 });
    }

    if (action === "save_payout_account") {
      const res = await saveCommunityPoolPayoutAccountAction({
        bankCode: body.bankCode,
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        accountName: body.accountName,
        autoPayoutEnabled: body.autoPayoutEnabled,
        clientToken: token,
      });
      return NextResponse.json(res, { status: res.success ? 200 : res.needLogin ? 401 : 400 });
    }

    if (action === "admin_update") {
      const res = await adminUpdatePoolContributionAction({
        contributionId: Number(body.contributionId),
        action: body.updateAction,
        adminNotes: body.adminNotes,
        clientToken: token,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "admin_payout") {
      const res = await adminExecutePoolPayoutAction({
        contributionId: Number(body.contributionId),
        mode: body.mode === "manual_settlement" ? "manual_settlement" : "paystack_transfer",
        manualReference: body.manualReference,
        adminNotes: body.adminNotes,
        clientToken: token,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "admin_set_pool_status") {
      if (typeof body.isOpen !== "boolean") {
        return NextResponse.json(
          { success: false, error: "Invalid pool status payload." },
          { status: 400 }
        );
      }
      try {
        const res = await adminSetCommunityPoolStatusAction({
          isOpen: body.isOpen,
          clientToken: token,
        });
        return NextResponse.json(res);
      } catch (err: any) {
        const isAuthErr = err?.message?.includes("Unauthorized") || err?.message?.includes("Access denied");
        return NextResponse.json(
          { success: false, error: err?.message || "Failed to update Community Pool status." },
          { status: isAuthErr ? 403 : 400 }
        );
      }
    }

    if (action === "admin_process_matured") {
      const admin = await getCurrentUser(token);
      if (!admin) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }
      const isOwner = admin.email === "johnosifriday@gmail.com" || admin.email === "johnfridayosi@gmail.com";
      if (!isOwner && admin.role !== "admin" && !canAccessModule(admin.adminRole, "community_pool", isOwner)) {
        return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
      }
      const res = await processMaturedCommunityPoolPayoutsAction({ triggeredByAdmin: admin });
      return NextResponse.json(res);
    }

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
      return NextResponse.json(res, {
        status: res.needLogin ? 401 : res.isFrozen ? 403 : 400,
      });
    }

    return NextResponse.json(res);
    });
  } catch (err: any) {
    console.error("[API /api/community-pool POST] Error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to process community pool request." },
      { status: 500 }
    );
  }
}
