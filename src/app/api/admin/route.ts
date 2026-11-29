import { NextRequest, NextResponse } from "next/server";
import {
  getMasterDashboardKPIs,
  getAdminMembersList,
  updateMemberRole,
  toggleMemberSuspension,
  adjustMemberPoints,
  adjustMemberTier,
  getAdminSupportTickets,
  updateSupportTicket,
  getAdminAuditLogs,
  getAdminReportData,
  getAdminSystemSettings,
  updateAdminSystemSettings,
  getAdminFinancialRecords,
  recordAdminRefund,
  adjustMemberWalletBalance,
  getAdminMentorsList,
  updateMentorshipBookingStatus,
} from "@/actions/admin-control";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action") || "kpis";

    if (action === "kpis") {
      const range = searchParams.get("range") || "all";
      const kpis = await getMasterDashboardKPIs(range);
      return NextResponse.json({ success: true, kpis });
    }

    if (action === "members") {
      const search = searchParams.get("search") || undefined;
      const role = searchParams.get("role") || undefined;
      const tier = searchParams.get("tier") || undefined;
      const members = await getAdminMembersList({ search, role, tier });
      return NextResponse.json({ success: true, members });
    }

    if (action === "tickets") {
      const status = searchParams.get("status") || undefined;
      const category = searchParams.get("category") || undefined;
      const search = searchParams.get("search") || undefined;
      const tickets = await getAdminSupportTickets({ status, category, search });
      return NextResponse.json({ success: true, tickets });
    }

    if (action === "audit-logs") {
      const category = searchParams.get("category") || undefined;
      const actionType = searchParams.get("type") || undefined;
      const logs = await getAdminAuditLogs({ category, actionType });
      return NextResponse.json({ success: true, logs });
    }

    if (action === "reports") {
      const reportType = (searchParams.get("type") as any) || "financial";
      const range = searchParams.get("range") || "all";
      const report = await getAdminReportData(reportType, range);
      return NextResponse.json(report);
    }

    if (action === "settings") {
      const settings = await getAdminSystemSettings();
      return NextResponse.json({ success: true, settings });
    }

    if (action === "financial-records") {
      const res = await getAdminFinancialRecords();
      return NextResponse.json(res);
    }

    if (action === "mentors") {
      const res = await getAdminMentorsList();
      return NextResponse.json(res);
    }

    return NextResponse.json({ success: false, error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error("[api/admin GET error]", error);
    return NextResponse.json({ success: false, error: error.message || "Admin authorization failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action } = body;

    if (action === "update-role") {
      const { userId, newRole, notes } = body;
      const res = await updateMemberRole(userId, newRole, notes);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "toggle-suspension") {
      const { userId, isSuspended, reason } = body;
      const res = await toggleMemberSuspension(userId, isSuspended, reason);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "adjust-points") {
      const { userId, pointsDelta, reason } = body;
      const res = await adjustMemberPoints(userId, pointsDelta, reason);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "adjust-tier") {
      const { userId, newTier, reason } = body;
      const res = await adjustMemberTier(userId, newTier, reason);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "update-ticket") {
      const { ticketId, ticketAction, payload } = body;
      const res = await updateSupportTicket(ticketId, ticketAction, payload || {});
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "update-settings") {
      const { settings } = body;
      const res = await updateAdminSystemSettings(settings || {});
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "record-refund") {
      const { paymentId, reason } = body;
      const res = await recordAdminRefund(Number(paymentId), reason || "Administrative refund");
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "adjust-wallet") {
      const { userId, amountDelta, reason } = body;
      const res = await adjustMemberWalletBalance(Number(userId), Number(amountDelta), reason || "Administrative wallet adjustment");
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "update-mentor-booking") {
      const { bookingId, status, notes } = body;
      const res = await updateMentorshipBookingStatus(bookingId, status, notes);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error("[api/admin POST error]", error);
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 });
  }
}
