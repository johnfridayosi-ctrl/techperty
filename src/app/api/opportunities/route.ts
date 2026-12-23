import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";
import {
  getMyOpportunityTrackers,
  updateOpportunityTracking,
  addOpportunityDocument,
  removeOpportunityDocument,
  toggleOpportunityBookmark,
  getRadarOpportunities,
  getAdminOpportunitiesList,
  adminCreateOpportunity,
  adminUpdateOpportunity,
  adminDeleteOpportunity,
  adminToggleOpportunityFeatured,
  adminToggleOpportunityStatus,
  getAdminOpportunityApplications,
  adminVerifyOpportunityOutcome,
  adminUpdateApplicationStage,
  getOpportunityManagers,
  searchUsersForManagerRole,
  toggleOpportunityManagerRole,
  isOpportunityManagerAuthorized,
} from "@/actions/opportunities";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "opportunities-get", "api");
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action") || "trackers";

    if (action === "public_list") {
      const opportunities = await getRadarOpportunities();
      return NextResponse.json({ success: true, opportunities });
    }

    if (action === "admin_list") {
      const res = await getAdminOpportunitiesList({
        status: searchParams.get("status") || undefined,
        category: searchParams.get("category") || undefined,
        search: searchParams.get("search") || undefined,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 403 });
    }

    if (action === "admin_applications") {
      const res = await getAdminOpportunityApplications({
        opportunityId: searchParams.get("opportunityId") || undefined,
        status: searchParams.get("status") || undefined,
        verifiedOnly: searchParams.get("verifiedOnly") === "true",
      });
      return NextResponse.json(res, { status: res.success ? 200 : 403 });
    }

    if (action === "list_managers") {
      const res = await getOpportunityManagers();
      return NextResponse.json(res, { status: res.success ? 200 : 403 });
    }

    if (action === "search_members") {
      const query = searchParams.get("query") || "";
      const res = await searchUsersForManagerRole(query);
      return NextResponse.json(res, { status: res.success ? 200 : 403 });
    }

    if (action === "auth_check") {
      const res = await isOpportunityManagerAuthorized();
      return NextResponse.json(res);
    }

    // Default: fetch member's personal trackers
    const trackers = await getMyOpportunityTrackers();
    return NextResponse.json({ success: true, trackers });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, trackers: [], error: err?.message || "Failed to process request" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "opportunities-post", "api");
    if (rateLimited) return rateLimited;

    const body = await request.json().catch(() => ({}));
    const { action = "update_status", ...data } = body;

    return withIdempotency(request, `opportunities:${action}`, body, async () => {

    // Member Actions
    if (action === "toggle_bookmark") {
      const res = await toggleOpportunityBookmark(data.opportunityId);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "upload_document") {
      const res = await addOpportunityDocument({
        opportunityId: data.opportunityId,
        document: data.document,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "remove_document") {
      const res = await removeOpportunityDocument({
        opportunityId: data.opportunityId,
        documentId: data.documentId,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    // Opportunity Manager / Admin Actions
    if (action === "create_opp") {
      const res = await adminCreateOpportunity(data);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "update_opp") {
      const res = await adminUpdateOpportunity(data.id, data);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "delete_opp") {
      const res = await adminDeleteOpportunity(data.id);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "toggle_featured") {
      const res = await adminToggleOpportunityFeatured(data.id, data.featured);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "toggle_status") {
      const res = await adminToggleOpportunityStatus(data.id, data.status);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "verify_outcome") {
      const res = await adminVerifyOpportunityOutcome({
        trackerId: data.trackerId,
        isVerified: data.isVerified,
        verifiedBy: data.verifiedBy,
        notes: data.notes,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "update_stage") {
      const res = await adminUpdateApplicationStage({
        trackerId: data.trackerId,
        status: data.status,
        notes: data.notes,
        selfReportedOutcome: data.selfReportedOutcome,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "toggle_manager_role") {
      const res = await toggleOpportunityManagerRole(data.userId, data.isManager);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    // Default: update_status or update_outcome for current user
    const res = await updateOpportunityTracking({
      opportunityId: data.opportunityId,
      status: data.status,
      selfReportedOutcome: data.selfReportedOutcome,
      notes: data.notes,
      reminderDate: data.reminderDate,
    });

    return NextResponse.json(res, { status: res.success ? 200 : 400 });
    });
  } catch (err: any) {
    console.error("[API Opportunities POST Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
