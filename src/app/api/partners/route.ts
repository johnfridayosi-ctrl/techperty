import { NextRequest, NextResponse } from "next/server";
import {
  signUpAsPartner,
  signInAsPartner,
  getMyPartnerProfile,
  getAdminPartnersList,
  updatePartnerAdminStatus,
  getAdminPartnerRedemptionsAudit,
  getAdminPartnerIssueReports,
  resolvePartnerIssue,
  getAdminPartnerSupportTickets,
  replyPartnerSupportTicket,
} from "@/actions/partners";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action") || "profile";

    if (action === "admin_list") {
      const partners = await getAdminPartnersList();
      return NextResponse.json({ success: true, partners });
    }

    if (action === "admin_redemptions") {
      const redemptions = await getAdminPartnerRedemptionsAudit();
      return NextResponse.json({ success: true, redemptions });
    }

    if (action === "admin_issues") {
      const issues = await getAdminPartnerIssueReports();
      return NextResponse.json({ success: true, issues });
    }

    if (action === "admin_tickets") {
      const tickets = await getAdminPartnerSupportTickets();
      return NextResponse.json({ success: true, tickets });
    }

    if (action === "admin_overview") {
      const [partners, redemptions, issues, tickets] = await Promise.all([
        getAdminPartnersList(),
        getAdminPartnerRedemptionsAudit(),
        getAdminPartnerIssueReports(),
        getAdminPartnerSupportTickets(),
      ]);
      return NextResponse.json({ success: true, partners, redemptions, issues, tickets });
    }

    const partner = await getMyPartnerProfile();
    return NextResponse.json({ success: true, partner });
  } catch (err: any) {
    return apiErrorResponse(err, "Failed to load partner data");
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action = "signup", ...data } = body;

    if (action === "admin_update_status") {
      const result = await updatePartnerAdminStatus(Number(data.partnerId), {
        status: data.status,
        verificationStatus: data.verificationStatus,
      });
      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    if (action === "admin_resolve_issue") {
      const result = await resolvePartnerIssue(Number(data.issueId), data.adminNote);
      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    if (action === "admin_reply_ticket") {
      const result = await replyPartnerSupportTicket(
        Number(data.ticketId),
        data.adminReply,
        data.status || "resolved"
      );
      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    if (action === "signin") {
      const result = await signInAsPartner({
        email: data.email,
        password: data.password,
      });

      const res = NextResponse.json(result, { status: result.success ? 200 : 400 });
      if (result.success && result.token) {
        res.cookies.set(COOKIE_NAME, result.token, {
          path: "/",
          maxAge: ONE_YEAR_MS / 1000,
          sameSite: "lax",
          secure: false,
          httpOnly: false,
        });
      }
      return res;
    }

    // Default: signup
    const result = await signUpAsPartner({
      name: data.name,
      email: data.email,
      password: data.password,
      businessName: data.businessName,
      category: data.category,
      location: data.location,
      city: data.city,
      state: data.state,
      phone: data.phone,
      websiteUrl: data.websiteUrl,
      description: data.description,
    });

    const res = NextResponse.json(result, { status: result.success ? 200 : 400 });
    if (result.success && result.token) {
      res.cookies.set(COOKIE_NAME, result.token, {
        path: "/",
        maxAge: ONE_YEAR_MS / 1000,
        sameSite: "lax",
        secure: false,
        httpOnly: false,
      });
    }
    return res;
  } catch (err: any) {
    console.error("[API Partners Error]", err);
    return apiErrorResponse(err, "Internal partner server error");
  }
}
