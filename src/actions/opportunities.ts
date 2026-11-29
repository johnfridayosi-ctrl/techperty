"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import {
  type ApplicationTrackingStatus,
  type OpportunityTrackerRecord,
  type ApplicationDocument,
} from "@/lib/opportunity-constants";

let isSchemaEnsured = false;

export async function ensureOpportunitySchema() {
  if (isSchemaEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS opportunity_trackers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        opportunityId VARCHAR(120) NOT NULL,
        status VARCHAR(40) NOT NULL DEFAULT 'discovered',
        selfReportedOutcome VARCHAR(120) DEFAULT 'Under Review',
        isVerifiedOutcome BOOLEAN DEFAULT FALSE,
        verifiedBy VARCHAR(120) NULL,
        verifiedAt DATETIME NULL,
        documents TEXT NULL,
        notes TEXT NULL,
        reminderDate DATETIME NULL,
        submittedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_opp (userId, opportunityId),
        INDEX idx_tracker_user (userId),
        INDEX idx_tracker_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});
    isSchemaEnsured = true;
  } catch (e) {
    console.warn("[Opportunities] Schema check notice:", e);
  }
}

/**
 * Get all tracking records for the authenticated member
 */
export async function getMyOpportunityTrackers(): Promise<OpportunityTrackerRecord[]> {
  try {
    await ensureOpportunitySchema();
    const user = await getCurrentUser();
    if (!user) return [];

    const rows = (await prisma.$queryRawUnsafe(
      `SELECT * FROM opportunity_trackers WHERE userId = ? ORDER BY updatedAt DESC`,
      user.id
    ).catch(() => [])) as any[];

    return (rows || []).map((row) => ({
      id: row.id,
      userId: row.userId,
      opportunityId: row.opportunityId,
      status: row.status as ApplicationTrackingStatus,
      selfReportedOutcome: row.selfReportedOutcome || "Under Review",
      isVerifiedOutcome: Boolean(row.isVerifiedOutcome),
      verifiedBy: row.verifiedBy,
      verifiedAt: row.verifiedAt ? new Date(row.verifiedAt).toISOString() : null,
      documents: row.documents ? JSON.parse(row.documents) : [],
      notes: row.notes || "",
      reminderDate: row.reminderDate ? new Date(row.reminderDate).toISOString() : null,
      submittedAt: row.submittedAt ? new Date(row.submittedAt).toISOString() : null,
      createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString(),
    }));
  } catch (err) {
    console.error("[getMyOpportunityTrackers] error:", err);
    return [];
  }
}

/**
 * Update opportunity application stage, self-reported outcome, notes, or reminder
 */
export async function updateOpportunityTracking(input: {
  opportunityId: string;
  status: ApplicationTrackingStatus;
  selfReportedOutcome?: string;
  notes?: string;
  reminderDate?: string | null;
}) {
  try {
    await ensureOpportunitySchema();
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Please sign in to track opportunities." };
    }

    const { opportunityId, status, selfReportedOutcome, notes, reminderDate } = input;
    const now = new Date();
    const submittedAtVal = (status === "submitted" || status === "under_review" || status === "successful") ? now : null;

    // Check if existing record exists
    const existing = (await prisma.$queryRawUnsafe(
      `SELECT id, documents, selfReportedOutcome, notes FROM opportunity_trackers WHERE userId = ? AND opportunityId = ? LIMIT 1`,
      user.id,
      opportunityId
    ).catch(() => [])) as any[];

    if (existing && existing.length > 0) {
      const current = existing[0];
      const outcomeVal = selfReportedOutcome !== undefined ? selfReportedOutcome : current.selfReportedOutcome;
      const notesVal = notes !== undefined ? notes : current.notes;

      await prisma.$executeRawUnsafe(
        `UPDATE opportunity_trackers 
         SET status = ?, selfReportedOutcome = ?, notes = ?, reminderDate = ?, 
             submittedAt = COALESCE(submittedAt, ?), updatedAt = NOW()
         WHERE id = ?`,
        status,
        outcomeVal || "Under Review",
        notesVal || "",
        reminderDate ? new Date(reminderDate) : null,
        submittedAtVal,
        current.id
      );
    } else {
      await prisma.$executeRawUnsafe(
        `INSERT INTO opportunity_trackers 
         (userId, opportunityId, status, selfReportedOutcome, notes, reminderDate, submittedAt, documents, isVerifiedOutcome)
         VALUES (?, ?, ?, ?, ?, ?, ?, '[]', FALSE)`,
        user.id,
        opportunityId,
        status,
        selfReportedOutcome || (status === "saved" ? "Bookmarked" : "In Progress"),
        notes || "",
        reminderDate ? new Date(reminderDate) : null,
        submittedAtVal
      );
    }

    try {
      revalidatePath("/workspace");
    } catch {}

    return {
      success: true,
      message: `Opportunity status updated to ${status.replace(/_/g, " ")}.`,
    };
  } catch (err: any) {
    console.error("[updateOpportunityTracking] error:", err);
    return { success: false, error: err?.message || "Failed to update tracking." };
  }
}

/**
 * Add an application document to the tracking record
 */
export async function addOpportunityDocument(input: {
  opportunityId: string;
  document: ApplicationDocument;
}) {
  try {
    await ensureOpportunitySchema();
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Please sign in to upload documents." };
    }

    const existing = (await prisma.$queryRawUnsafe(
      `SELECT id, documents, status FROM opportunity_trackers WHERE userId = ? AND opportunityId = ? LIMIT 1`,
      user.id,
      input.opportunityId
    ).catch(() => [])) as any[];

    let docs: ApplicationDocument[] = [];
    let trackerId: number;

    if (existing && existing.length > 0) {
      trackerId = existing[0].id;
      docs = existing[0].documents ? JSON.parse(existing[0].documents) : [];
      docs.push(input.document);

      await prisma.$executeRawUnsafe(
        `UPDATE opportunity_trackers SET documents = ?, updatedAt = NOW() WHERE id = ?`,
        JSON.stringify(docs),
        trackerId
      );
    } else {
      docs = [input.document];
      await prisma.$executeRawUnsafe(
        `INSERT INTO opportunity_trackers 
         (userId, opportunityId, status, selfReportedOutcome, documents, isVerifiedOutcome)
         VALUES (?, ?, 'application_started', 'Preparing Documents', ?, FALSE)`,
        user.id,
        input.opportunityId,
        JSON.stringify(docs)
      );
    }

    return {
      success: true,
      documents: docs,
      message: `${input.document.name} uploaded successfully.`,
    };
  } catch (err: any) {
    console.error("[addOpportunityDocument] error:", err);
    return { success: false, error: err?.message || "Failed to save document." };
  }
}

/**
 * Remove an application document
 */
export async function removeOpportunityDocument(input: {
  opportunityId: string;
  documentId: string;
}) {
  try {
    await ensureOpportunitySchema();
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Authentication required." };
    }

    const existing = (await prisma.$queryRawUnsafe(
      `SELECT id, documents FROM opportunity_trackers WHERE userId = ? AND opportunityId = ? LIMIT 1`,
      user.id,
      input.opportunityId
    ).catch(() => [])) as any[];

    if (!existing || existing.length === 0) {
      return { success: false, error: "Record not found." };
    }

    const trackerId = existing[0].id;
    let docs: ApplicationDocument[] = existing[0].documents ? JSON.parse(existing[0].documents) : [];
    docs = docs.filter((d) => d.id !== input.documentId);

    await prisma.$executeRawUnsafe(
      `UPDATE opportunity_trackers SET documents = ?, updatedAt = NOW() WHERE id = ?`,
      JSON.stringify(docs),
      trackerId
    );

    return { success: true, documents: docs, message: "Document removed." };
  } catch (err: any) {
    console.error("[removeOpportunityDocument] error:", err);
    return { success: false, error: err?.message || "Failed to remove document." };
  }
}

/**
 * Toggle bookmark / save status for an opportunity
 */
export async function toggleOpportunityBookmark(opportunityId: string) {
  try {
    await ensureOpportunitySchema();
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Please sign in to save opportunities." };
    }

    const existing = (await prisma.$queryRawUnsafe(
      `SELECT id, status FROM opportunity_trackers WHERE userId = ? AND opportunityId = ? LIMIT 1`,
      user.id,
      opportunityId
    ).catch(() => [])) as any[];

    if (existing && existing.length > 0) {
      const current = existing[0];
      const newStatus = current.status === "saved" ? "discovered" : "saved";
      await prisma.$executeRawUnsafe(
        `UPDATE opportunity_trackers SET status = ?, updatedAt = NOW() WHERE id = ?`,
        newStatus,
        current.id
      );
      return {
        success: true,
        saved: newStatus === "saved",
        status: newStatus,
        message: newStatus === "saved" ? "Saved to your radar bookmarks!" : "Removed from saved opportunities.",
      };
    } else {
      await prisma.$executeRawUnsafe(
        `INSERT INTO opportunity_trackers (userId, opportunityId, status, selfReportedOutcome, documents, isVerifiedOutcome)
         VALUES (?, ?, 'saved', 'Bookmarked', '[]', FALSE)`,
        user.id,
        opportunityId
      );
      return {
        success: true,
        saved: true,
        status: "saved",
        message: "Saved to your radar bookmarks!",
      };
    }
  } catch (err: any) {
    console.error("[toggleOpportunityBookmark] error:", err);
    return { success: false, error: err?.message || "Failed to toggle bookmark." };
  }
}

/**
 * Admin: verify a self-reported application outcome (mark as official verified result)
 */
export async function adminVerifyOpportunityOutcome(input: {
  trackerId: number;
  isVerified: boolean;
  verifiedBy?: string;
  notes?: string;
}) {
  try {
    await ensureOpportunitySchema();
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "admin" && (admin as any).role !== "super_admin")) {
      return { success: false, error: "Unauthorized. Administrator rights required." };
    }

    await prisma.$executeRawUnsafe(
      `UPDATE opportunity_trackers 
       SET isVerifiedOutcome = ?, verifiedBy = ?, verifiedAt = NOW() 
       WHERE id = ?`,
      input.isVerified,
      input.verifiedBy || admin.name || "Rox Tech Admin Desk",
      input.trackerId
    );

    return {
      success: true,
      message: input.isVerified ? "Application outcome verified successfully!" : "Outcome verification revoked.",
    };
  } catch (err: any) {
    console.error("[adminVerifyOpportunityOutcome] error:", err);
    return { success: false, error: err?.message || "Failed to verify outcome." };
  }
}
