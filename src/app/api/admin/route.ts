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
import {
  getAdminStats,
  getAdminManagementData,
  adminCreateClass,
  adminUpdateClass,
  adminUploadClassPdf,
  adminCreateCourse,
  adminUpdateCourse,
  adminUpdateLesson,
  adminCreateLesson,
  adminDeleteLesson,
  adminCreateOpportunity,
  adminUpdateOpportunity,
  adminUpdatePlan,
  adminUpdateCommunityThread,
  adminReplyToCommunityThread,
  getAdminMachineManagement,
  adminUpdateOpportunityOwner,
  adminAddOpportunityNote,
  getAdminCommunityThread,
} from "@/actions/admin";
import {
  getAdminRewardsData,
  adminProcessWithdrawal,
  adminCreateRewardTask,
  adminUpdateRewardTask,
  adminDeleteRewardTask,
  adminReviewTaskSubmission,
  adminAdjustUserPoints,
  adminGetRewardsCatalogue,
  adminGetRedemptions,
  adminGetFinancialAuditReport,
  adminSetRewardStock,
} from "@/actions/admin-rewards";
import {
  adminCreateRewardAction,
  adminUpdateRewardAction,
  adminUpdateRedemptionStatusAction,
  adminRefundRedemptionAction,
} from "@/actions/rewards-marketplace";
import { runRecurringBillingNowAction } from "@/actions/member";
import { apiErrorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "admin-get", "admin");
    if (rateLimited) return rateLimited;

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

    if (action === "stats") {
      const data = await getAdminStats();
      return NextResponse.json({ success: true, data });
    }

    if (action === "management") {
      const data = await getAdminManagementData();
      return NextResponse.json({ success: true, data });
    }

    if (action === "machine-management") {
      const opportunityId = Number(searchParams.get("opportunityId"));
      const data = await getAdminMachineManagement(opportunityId);
      return NextResponse.json({ success: true, data });
    }

    if (action === "community-thread") {
      const postId = Number(searchParams.get("postId"));
      const data = await getAdminCommunityThread(postId);
      return NextResponse.json({ success: true, data });
    }

    if (action === "rewards-data") {
      const data = await getAdminRewardsData();
      return NextResponse.json({ success: true, data });
    }

    if (action === "rewards-catalogue") {
      const data = await adminGetRewardsCatalogue();
      return NextResponse.json({ success: true, data });
    }

    if (action === "redemptions") {
      const status = searchParams.get("status") || undefined;
      const data = await adminGetRedemptions(status);
      return NextResponse.json({ success: true, data });
    }

    if (action === "financial-audit-report") {
      const data = await adminGetFinancialAuditReport();
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json({ success: false, error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error("[api/admin GET error]", error);
    return apiErrorResponse(error, "Admin authorization failed");
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "admin-post", "admin");
    if (rateLimited) return rateLimited;

    const body = await request.json().catch(() => ({}));
    const { action } = body;

    return withIdempotency(request, `admin:${action || "unknown"}`, body, async () => {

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

    if (action === "run-renewals") {
      const data = await runRecurringBillingNowAction();
      return NextResponse.json({ success: true, data });
    }

    if (action === "create-class") {
      const data = await adminCreateClass(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-class") {
      const data = await adminUpdateClass(Number(body.id), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "upload-class-pdf") {
      const data = await adminUploadClassPdf(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "create-course") {
      const data = await adminCreateCourse(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-course") {
      const data = await adminUpdateCourse(Number(body.id), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "create-lesson") {
      const data = await adminCreateLesson(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-lesson") {
      const data = await adminUpdateLesson(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "delete-lesson") {
      const data = await adminDeleteLesson({ id: Number(body.id) });
      return NextResponse.json({ success: true, data });
    }

    if (action === "create-opportunity") {
      const data = await adminCreateOpportunity(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-opportunity") {
      const data = await adminUpdateOpportunity(Number(body.id), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-plan") {
      const data = await adminUpdatePlan(Number(body.id), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-community-thread") {
      const data = await adminUpdateCommunityThread(Number(body.postId), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "reply-community-thread") {
      const data = await adminReplyToCommunityThread(
        Number(body.postId),
        body.body,
        body.parentCommentId,
        body.quotedText
      );
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-opportunity-owner") {
      const data = await adminUpdateOpportunityOwner(Number(body.pledgeId), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "add-opportunity-note") {
      const data = await adminAddOpportunityNote(Number(body.opportunityId), body.note);
      return NextResponse.json({ success: true, data });
    }

    if (action === "process-withdrawal") {
      const data = await adminProcessWithdrawal(
        Number(body.requestId),
        body.withdrawalAction,
        body.adminNote
      );
      return NextResponse.json({ success: true, data });
    }

    if (action === "create-reward-task") {
      const data = await adminCreateRewardTask(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-reward-task") {
      const data = await adminUpdateRewardTask(Number(body.taskId), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "delete-reward-task") {
      const data = await adminDeleteRewardTask(Number(body.taskId));
      return NextResponse.json({ success: true, data });
    }

    if (action === "review-task-submission") {
      const data = await adminReviewTaskSubmission(
        Number(body.submissionId),
        body.status,
        body.adminNote
      );
      return NextResponse.json({ success: true, data });
    }

    if (action === "adjust-user-points") {
      const data = await adminAdjustUserPoints(Number(body.userId), Number(body.amount), body.reason);
      return NextResponse.json({ success: true, data });
    }

    if (action === "create-reward") {
      const data = await adminCreateRewardAction(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-reward") {
      const data = await adminUpdateRewardAction(Number(body.id), body.data || {});
      return NextResponse.json({ success: true, data });
    }

    if (action === "set-reward-stock") {
      const data = await adminSetRewardStock(Number(body.rewardId), Number(body.stock));
      return NextResponse.json({ success: true, data });
    }

    if (action === "update-redemption-status") {
      const data = await adminUpdateRedemptionStatusAction(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    if (action === "refund-redemption") {
      const data = await adminRefundRedemptionAction(body.payload || body);
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
    });
  } catch (error: any) {
    console.error("[api/admin POST error]", error);
    return apiErrorResponse(error, "Internal server error");
  }
}
