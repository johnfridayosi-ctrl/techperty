import { NextRequest, NextResponse } from "next/server";
import {
  getMyOpportunityTrackers,
  updateOpportunityTracking,
  addOpportunityDocument,
  removeOpportunityDocument,
  toggleOpportunityBookmark,
} from "@/actions/opportunities";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const trackers = await getMyOpportunityTrackers();
    return NextResponse.json({ success: true, trackers });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, trackers: [], error: err?.message || "Failed to fetch trackers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action = "update_status", ...data } = body;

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

    // Default: update_status or update_outcome
    const res = await updateOpportunityTracking({
      opportunityId: data.opportunityId,
      status: data.status,
      selfReportedOutcome: data.selfReportedOutcome,
      notes: data.notes,
      reminderDate: data.reminderDate,
    });

    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  } catch (err: any) {
    console.error("[API Opportunities POST Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
