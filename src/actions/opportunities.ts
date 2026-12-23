"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { sanitizeFilename } from "@/lib/upload-security";
import { revalidatePath } from "next/cache";
import {
  type ApplicationTrackingStatus,
  type OpportunityTrackerRecord,
  type ApplicationDocument,
  type OpportunityItem,
  SEEDED_OPPORTUNITIES,
  OPPORTUNITY_CATEGORIES,
} from "@/lib/opportunity-constants";

let isSchemaEnsured = false;

export async function ensureOpportunitySchema() {
  if (isSchemaEnsured) return;
  try {
    // 1. Ensure opportunity_trackers table exists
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

    // 2. Ensure isOpportunityManager column on users table
    await prisma.$executeRawUnsafe(
      "ALTER TABLE users ADD COLUMN isOpportunityManager TINYINT(1) DEFAULT 0"
    ).catch(() => {});

    // 3. Ensure radar_opportunities table exists
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS radar_opportunities (
        id VARCHAR(120) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        organization VARCHAR(255) NOT NULL,
        category VARCHAR(64) NOT NULL,
        categoryLabel VARCHAR(120) NOT NULL,
        location VARCHAR(120) NOT NULL,
        isRemote TINYINT(1) DEFAULT 0,
        eligibility TEXT NOT NULL,
        requiredQualifications TEXT NOT NULL,
        financialValue VARCHAR(120) NULL,
        applicationFee VARCHAR(120) NULL,
        deadline VARCHAR(64) NOT NULL,
        closingDate VARCHAR(64) NOT NULL,
        publicationDate VARCHAR(64) NOT NULL,
        requiredDocuments TEXT NOT NULL,
        applicationInstructions TEXT NOT NULL,
        officialUrl VARCHAR(500) NULL,
        contactDetails VARCHAR(255) NULL,
        verificationStatus VARCHAR(64) NOT NULL DEFAULT 'platform_verified',
        applyType VARCHAR(32) NOT NULL DEFAULT 'both',
        featured TINYINT(1) DEFAULT 0,
        skills TEXT NULL,
        status VARCHAR(32) DEFAULT 'active',
        createdBy VARCHAR(120) NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_radar_cat (category),
        INDEX idx_radar_status (status),
        INDEX idx_radar_feat (featured)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `).catch(() => {});

    // 4. Auto-seed radar_opportunities if empty
    try {
      const countRes = (await prisma.$queryRawUnsafe(
        "SELECT COUNT(*) as count FROM radar_opportunities"
      ).catch(() => [])) as any[];
      const oppCount = Number(countRes?.[0]?.count ?? 0);
      if (oppCount === 0) {
        for (const opp of SEEDED_OPPORTUNITIES) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO radar_opportunities (
              id, title, description, organization, category, categoryLabel, location, isRemote,
              eligibility, requiredQualifications, financialValue, applicationFee, deadline,
              closingDate, publicationDate, requiredDocuments, applicationInstructions, officialUrl,
              contactDetails, verificationStatus, applyType, featured, skills, status, createdBy
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE updatedAt = updatedAt`,
            String(opp.id),
            opp.title,
            opp.description,
            opp.organization,
            opp.category,
            opp.categoryLabel,
            opp.location,
            opp.isRemote ? 1 : 0,
            JSON.stringify(opp.eligibility || []),
            JSON.stringify(opp.requiredQualifications || []),
            opp.financialValue || "",
            opp.applicationFee || "",
            opp.deadline || "",
            opp.closingDate || "",
            opp.publicationDate || "",
            JSON.stringify(opp.requiredDocuments || []),
            opp.applicationInstructions || "",
            opp.officialUrl || "",
            opp.contactDetails || "",
            opp.verificationStatus || "platform_verified",
            opp.applyType || "both",
            opp.featured ? 1 : 0,
            JSON.stringify(opp.skills || []),
            "active",
            "Rox Tech Opportunity Desk"
          ).catch(() => {});
        }
      }
    } catch (seedErr) {
      console.warn("[Opportunities] Auto-seed note:", seedErr);
    }

    // 5. Ensure owner accounts have admin and isOpportunityManager rights
    await prisma.$executeRawUnsafe(
      "UPDATE users SET role = 'admin', isOpportunityManager = 1 WHERE email IN ('johnosifriday@gmail.com', 'johnfridayosi@gmail.com')"
    ).catch(() => {});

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

    const rawDoc = input?.document;
    if (!rawDoc || !rawDoc.name || !rawDoc.fileUrl) {
      return { success: false, error: "Invalid document metadata." };
    }
    const urlStr = String(rawDoc.fileUrl).trim();
    if (!urlStr.startsWith("https://") && !urlStr.startsWith("http://") && !urlStr.startsWith("blob:")) {
      return { success: false, error: "Invalid document URL scheme." };
    }
    const sanitizedDoc: ApplicationDocument = {
      ...rawDoc,
      id: sanitizeFilename(String(rawDoc.id || `doc_${Date.now()}`)),
      name: sanitizeFilename(String(rawDoc.name)),
      fileUrl: urlStr.slice(0, 1000),
      fileType: String(rawDoc.fileType || "application/pdf").slice(0, 100),
      fileSize: String(rawDoc.fileSize || "0 MB").slice(0, 32),
      uploadedAt: String(rawDoc.uploadedAt || new Date().toISOString()).slice(0, 64),
    };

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
      if (docs.length >= 20) {
        return { success: false, error: "Maximum 20 documents per application reached." };
      }
      docs.push(sanitizedDoc);

      await prisma.$executeRawUnsafe(
        `UPDATE opportunity_trackers SET documents = ?, updatedAt = NOW() WHERE id = ?`,
        JSON.stringify(docs),
        trackerId
      );
    } else {
      docs = [sanitizedDoc];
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
      message: `${sanitizedDoc.name} uploaded successfully.`,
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
 * Helper to verify if the current user is an Admin or an Opportunity Manager
 */
export async function isOpportunityManagerAuthorized(): Promise<{
  authorized: boolean;
  user?: any;
  error?: string;
}> {
  await ensureOpportunitySchema();
  const user = await getCurrentUser();
  if (!user) {
    return { authorized: false, error: "Authentication required. Please sign in." };
  }
  const isOwner = user.email === "johnosifriday@gmail.com" || user.email === "johnfridayosi@gmail.com";
  const isManager =
    isOwner ||
    user.role === "admin" ||
    (user as any).role === "super_admin" ||
    (user as any).role === "opportunity_manager" ||
    Boolean((user as any).isOpportunityManager);

  if (!isManager) {
    return {
      authorized: false,
      user,
      error: "Unauthorized. Administrator or Opportunity Manager rights required.",
    };
  }
  return { authorized: true, user };
}

/**
 * Fetch all published opportunities for public member radar view
 */
export async function getRadarOpportunities(): Promise<OpportunityItem[]> {
  try {
    await ensureOpportunitySchema();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT * FROM radar_opportunities WHERE status != 'archived' ORDER BY featured DESC, createdAt DESC`
    ).catch(() => [])) as any[];

    if (!rows || rows.length === 0) {
      return SEEDED_OPPORTUNITIES;
    }

    return rows.map((r: any) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      organization: r.organization,
      category: r.category,
      categoryLabel: r.categoryLabel,
      location: r.location,
      isRemote: Boolean(r.isRemote),
      eligibility: r.eligibility ? JSON.parse(r.eligibility) : [],
      requiredQualifications: r.requiredQualifications ? JSON.parse(r.requiredQualifications) : [],
      financialValue: r.financialValue || "",
      applicationFee: r.applicationFee || "",
      deadline: r.deadline || "",
      closingDate: r.closingDate || "",
      publicationDate: r.publicationDate || "",
      requiredDocuments: r.requiredDocuments ? JSON.parse(r.requiredDocuments) : [],
      applicationInstructions: r.applicationInstructions || "",
      officialUrl: r.officialUrl || "",
      contactDetails: r.contactDetails || "",
      verificationStatus: r.verificationStatus || "platform_verified",
      applyType: r.applyType || "both",
      featured: Boolean(r.featured),
      skills: r.skills ? JSON.parse(r.skills) : [],
      status: r.status || "active",
    }));
  } catch (err) {
    console.warn("[getRadarOpportunities] fallback to seeds:", err);
    return SEEDED_OPPORTUNITIES;
  }
}

/**
 * Manager: Get all opportunities with comprehensive analytics and application counts
 */
export async function getAdminOpportunitiesList(params?: {
  status?: string;
  category?: string;
  search?: string;
}) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) {
      return { success: false, error: auth.error, opportunities: [], stats: null };
    }

    const opps = (await prisma.$queryRawUnsafe(
      `SELECT r.*, 
         COUNT(t.id) as totalApplications,
         SUM(CASE WHEN t.status = 'submitted' THEN 1 ELSE 0 END) as submittedCount,
         SUM(CASE WHEN t.status = 'under_review' THEN 1 ELSE 0 END) as reviewCount,
         SUM(CASE WHEN t.status = 'successful' THEN 1 ELSE 0 END) as successfulCount,
         SUM(CASE WHEN t.isVerifiedOutcome = 1 THEN 1 ELSE 0 END) as verifiedCount
       FROM radar_opportunities r
       LEFT JOIN opportunity_trackers t ON t.opportunityId = r.id
       GROUP BY r.id
       ORDER BY r.featured DESC, r.createdAt DESC`
    ).catch(() => [])) as any[];

    const parsedOpps = (opps || []).map((r: any) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      organization: r.organization,
      category: r.category,
      categoryLabel: r.categoryLabel,
      location: r.location,
      isRemote: Boolean(r.isRemote),
      eligibility: r.eligibility ? JSON.parse(r.eligibility) : [],
      requiredQualifications: r.requiredQualifications ? JSON.parse(r.requiredQualifications) : [],
      financialValue: r.financialValue || "",
      applicationFee: r.applicationFee || "",
      deadline: r.deadline || "",
      closingDate: r.closingDate || "",
      publicationDate: r.publicationDate || "",
      requiredDocuments: r.requiredDocuments ? JSON.parse(r.requiredDocuments) : [],
      applicationInstructions: r.applicationInstructions || "",
      officialUrl: r.officialUrl || "",
      contactDetails: r.contactDetails || "",
      verificationStatus: r.verificationStatus || "platform_verified",
      applyType: r.applyType || "both",
      featured: Boolean(r.featured),
      skills: r.skills ? JSON.parse(r.skills) : [],
      status: r.status || "active",
      createdBy: r.createdBy || "Admin Desk",
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : null,
      stats: {
        totalApplications: Number(r.totalApplications || 0),
        submittedCount: Number(r.submittedCount || 0),
        reviewCount: Number(r.reviewCount || 0),
        successfulCount: Number(r.successfulCount || 0),
        verifiedCount: Number(r.verifiedCount || 0),
      },
    }));

    // Calculate ecosystem aggregate stats
    const totalPublished = parsedOpps.length;
    const activeCount = parsedOpps.filter((o: any) => o.status === "active").length;
    const featuredCount = parsedOpps.filter((o: any) => o.featured).length;
    const totalApps = parsedOpps.reduce((acc: number, o: any) => acc + o.stats.totalApplications, 0);
    const verifiedOutcomes = parsedOpps.reduce((acc: number, o: any) => acc + o.stats.verifiedCount, 0);

    return {
      success: true,
      opportunities: parsedOpps,
      stats: {
        totalPublished,
        activeCount,
        featuredCount,
        totalApplications: totalApps,
        verifiedOutcomes,
      },
    };
  } catch (err: any) {
    console.error("[getAdminOpportunitiesList] error:", err);
    return { success: false, error: err?.message || "Failed to load opportunities.", opportunities: [], stats: null };
  }
}

/**
 * Manager: Create a new Opportunity with all 17 properties
 */
export async function adminCreateOpportunity(input: {
  title: string;
  description: string;
  organization: string;
  category: string;
  location: string;
  isRemote?: boolean;
  eligibility: string[];
  requiredQualifications: string[];
  financialValue?: string;
  applicationFee?: string;
  deadline: string;
  closingDate?: string;
  publicationDate?: string;
  requiredDocuments: string[];
  applicationInstructions: string;
  officialUrl?: string;
  contactDetails?: string;
  verificationStatus?: "platform_verified" | "partner_verified" | "community_vetted";
  applyType?: "internal" | "external" | "both";
  featured?: boolean;
  skills?: string[];
  status?: "active" | "draft" | "archived";
}) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    if (!input.title?.trim() || !input.organization?.trim() || !input.category) {
      return { success: false, error: "Title, organization, and category are required." };
    }

    const catObj = OPPORTUNITY_CATEGORIES.find((c) => c.id === input.category);
    const categoryLabel = catObj?.label || input.category.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

    const oppId = `opp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date();
    const pubDate = input.publicationDate || now.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
    const closingDate = input.closingDate || input.deadline || "2027-12-31";

    await prisma.$executeRawUnsafe(
      `INSERT INTO radar_opportunities (
        id, title, description, organization, category, categoryLabel, location, isRemote,
        eligibility, requiredQualifications, financialValue, applicationFee, deadline,
        closingDate, publicationDate, requiredDocuments, applicationInstructions, officialUrl,
        contactDetails, verificationStatus, applyType, featured, skills, status, createdBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      oppId,
      input.title.trim(),
      input.description || "",
      input.organization.trim(),
      input.category,
      categoryLabel,
      input.location || "Lagos, Nigeria",
      input.isRemote ? 1 : 0,
      JSON.stringify(input.eligibility || []),
      JSON.stringify(input.requiredQualifications || []),
      input.financialValue || "",
      input.applicationFee || "Free",
      input.deadline || "Open Enrollment",
      closingDate,
      pubDate,
      JSON.stringify(input.requiredDocuments || []),
      input.applicationInstructions || "Apply through the official channel with your Rox ID.",
      input.officialUrl || "",
      input.contactDetails || "",
      input.verificationStatus || "platform_verified",
      input.applyType || "both",
      input.featured ? 1 : 0,
      JSON.stringify(input.skills || []),
      input.status || "active",
      auth.user?.name || auth.user?.email || "Opportunity Manager"
    );

    try {
      revalidatePath("/workspace");
      revalidatePath("/admin");
    } catch {}

    return {
      success: true,
      id: oppId,
      message: `Opportunity "${input.title}" published to Radar successfully!`,
    };
  } catch (err: any) {
    console.error("[adminCreateOpportunity] error:", err);
    return { success: false, error: err?.message || "Failed to create opportunity." };
  }
}

/**
 * Manager: Update an existing Opportunity
 */
export async function adminUpdateOpportunity(
  id: string,
  input: {
    title?: string;
    description?: string;
    organization?: string;
    category?: string;
    location?: string;
    isRemote?: boolean;
    eligibility?: string[];
    requiredQualifications?: string[];
    financialValue?: string;
    applicationFee?: string;
    deadline?: string;
    closingDate?: string;
    publicationDate?: string;
    requiredDocuments?: string[];
    applicationInstructions?: string;
    officialUrl?: string;
    contactDetails?: string;
    verificationStatus?: "platform_verified" | "partner_verified" | "community_vetted";
    applyType?: "internal" | "external" | "both";
    featured?: boolean;
    skills?: string[];
    status?: "active" | "draft" | "archived" | "closed";
  }
) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    const existing = (await prisma.$queryRawUnsafe(
      `SELECT * FROM radar_opportunities WHERE id = ? LIMIT 1`,
      id
    ).catch(() => [])) as any[];

    if (!existing || existing.length === 0) {
      return { success: false, error: "Opportunity not found in database." };
    }

    const current = existing[0];
    const cat = input.category || current.category;
    const catObj = OPPORTUNITY_CATEGORIES.find((c) => c.id === cat);
    const categoryLabel = catObj?.label || current.categoryLabel;

    await prisma.$executeRawUnsafe(
      `UPDATE radar_opportunities 
       SET title = ?, description = ?, organization = ?, category = ?, categoryLabel = ?,
           location = ?, isRemote = ?, eligibility = ?, requiredQualifications = ?,
           financialValue = ?, applicationFee = ?, deadline = ?, closingDate = ?,
           publicationDate = ?, requiredDocuments = ?, applicationInstructions = ?,
           officialUrl = ?, contactDetails = ?, verificationStatus = ?, applyType = ?,
           featured = ?, skills = ?, status = ?, updatedAt = NOW()
       WHERE id = ?`,
      input.title !== undefined ? input.title.trim() : current.title,
      input.description !== undefined ? input.description : current.description,
      input.organization !== undefined ? input.organization.trim() : current.organization,
      cat,
      categoryLabel,
      input.location !== undefined ? input.location : current.location,
      input.isRemote !== undefined ? (input.isRemote ? 1 : 0) : current.isRemote,
      input.eligibility !== undefined ? JSON.stringify(input.eligibility) : current.eligibility,
      input.requiredQualifications !== undefined ? JSON.stringify(input.requiredQualifications) : current.requiredQualifications,
      input.financialValue !== undefined ? input.financialValue : current.financialValue,
      input.applicationFee !== undefined ? input.applicationFee : current.applicationFee,
      input.deadline !== undefined ? input.deadline : current.deadline,
      input.closingDate !== undefined ? input.closingDate : current.closingDate,
      input.publicationDate !== undefined ? input.publicationDate : current.publicationDate,
      input.requiredDocuments !== undefined ? JSON.stringify(input.requiredDocuments) : current.requiredDocuments,
      input.applicationInstructions !== undefined ? input.applicationInstructions : current.applicationInstructions,
      input.officialUrl !== undefined ? input.officialUrl : current.officialUrl,
      input.contactDetails !== undefined ? input.contactDetails : current.contactDetails,
      input.verificationStatus !== undefined ? input.verificationStatus : current.verificationStatus,
      input.applyType !== undefined ? input.applyType : current.applyType,
      input.featured !== undefined ? (input.featured ? 1 : 0) : current.featured,
      input.skills !== undefined ? JSON.stringify(input.skills) : current.skills,
      input.status !== undefined ? input.status : current.status,
      id
    );

    try {
      revalidatePath("/workspace");
      revalidatePath("/admin");
    } catch {}

    return { success: true, message: "Opportunity updated successfully!" };
  } catch (err: any) {
    console.error("[adminUpdateOpportunity] error:", err);
    return { success: false, error: err?.message || "Failed to update opportunity." };
  }
}

/**
 * Manager: Toggle Featured status
 */
export async function adminToggleOpportunityFeatured(id: string, featured: boolean) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) return { success: false, error: auth.error };

    await prisma.$executeRawUnsafe(
      `UPDATE radar_opportunities SET featured = ?, updatedAt = NOW() WHERE id = ?`,
      featured ? 1 : 0,
      id
    );
    return { success: true, message: featured ? "Pinned as featured opportunity!" : "Removed from featured." };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to toggle featured status." };
  }
}

/**
 * Manager: Toggle Status (active, archived, draft, closed)
 */
export async function adminToggleOpportunityStatus(id: string, status: "active" | "draft" | "archived" | "closed") {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) return { success: false, error: auth.error };

    await prisma.$executeRawUnsafe(
      `UPDATE radar_opportunities SET status = ?, updatedAt = NOW() WHERE id = ?`,
      status,
      id
    );
    return { success: true, message: `Opportunity status changed to ${status}.` };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update status." };
  }
}

/**
 * Manager: Delete an opportunity
 */
export async function adminDeleteOpportunity(id: string) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) return { success: false, error: auth.error };

    await prisma.$executeRawUnsafe(`DELETE FROM radar_opportunities WHERE id = ?`, id);
    return { success: true, message: "Opportunity deleted permanently." };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to delete opportunity." };
  }
}

/**
 * Manager: Review all member applications & tracking records
 */
export async function getAdminOpportunityApplications(params?: {
  opportunityId?: string;
  status?: string;
  verifiedOnly?: boolean;
}) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) {
      return { success: false, error: auth.error, applications: [] };
    }

    let query = `
      SELECT t.*, 
             u.name as applicantName, u.email as applicantEmail, u.membershipTier as applicantTier,
             r.title as opportunityTitle, r.category as opportunityCategory, r.organization as opportunityOrg
      FROM opportunity_trackers t
      LEFT JOIN users u ON u.id = t.userId
      LEFT JOIN radar_opportunities r ON r.id = t.opportunityId
      WHERE 1=1
    `;
    const args: any[] = [];

    if (params?.opportunityId && params.opportunityId !== "all") {
      query += ` AND t.opportunityId = ?`;
      args.push(params.opportunityId);
    }
    if (params?.status && params.status !== "all") {
      query += ` AND t.status = ?`;
      args.push(params.status);
    }
    if (params?.verifiedOnly) {
      query += ` AND t.isVerifiedOutcome = 1`;
    }

    query += ` ORDER BY t.updatedAt DESC LIMIT 200`;

    const rows = (await prisma.$queryRawUnsafe(query, ...args).catch(() => [])) as any[];

    const apps = (rows || []).map((row: any) => ({
      id: row.id,
      userId: row.userId,
      applicantName: row.applicantName || "Member",
      applicantEmail: row.applicantEmail || "member@roxtech.org",
      applicantTier: row.applicantTier || "standard",
      opportunityId: row.opportunityId,
      opportunityTitle: row.opportunityTitle || row.opportunityId,
      opportunityCategory: row.opportunityCategory || "General",
      opportunityOrg: row.opportunityOrg || "Rox Tech Network",
      status: row.status as ApplicationTrackingStatus,
      selfReportedOutcome: row.selfReportedOutcome || "Under Review",
      isVerifiedOutcome: Boolean(row.isVerifiedOutcome),
      verifiedBy: row.verifiedBy,
      verifiedAt: row.verifiedAt ? new Date(row.verifiedAt).toISOString() : null,
      documents: row.documents ? JSON.parse(row.documents) : [],
      notes: row.notes || "",
      reminderDate: row.reminderDate ? new Date(row.reminderDate).toISOString() : null,
      submittedAt: row.submittedAt ? new Date(row.submittedAt).toISOString() : null,
      createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
    }));

    return { success: true, applications: apps };
  } catch (err: any) {
    console.error("[getAdminOpportunityApplications] error:", err);
    return { success: false, error: err?.message || "Failed to load applications.", applications: [] };
  }
}

/**
 * Manager / Admin: Verify or Revoke a member's self-reported outcome
 */
export async function adminVerifyOpportunityOutcome(input: {
  trackerId: number;
  isVerified: boolean;
  verifiedBy?: string;
  notes?: string;
}) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    const reviewer = input.verifiedBy || auth.user.name || auth.user.email || "Opportunity Manager Desk";

    await prisma.$executeRawUnsafe(
      `UPDATE opportunity_trackers 
       SET isVerifiedOutcome = ?, verifiedBy = ?, verifiedAt = NOW(),
           notes = COALESCE(?, notes), updatedAt = NOW()
       WHERE id = ?`,
      input.isVerified ? 1 : 0,
      input.isVerified ? reviewer : null,
      input.notes ? input.notes : null,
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

/**
 * Manager / Admin: Update an applicant's stage directly
 */
export async function adminUpdateApplicationStage(input: {
  trackerId: number;
  status: ApplicationTrackingStatus;
  notes?: string;
  selfReportedOutcome?: string;
}) {
  try {
    const auth = await isOpportunityManagerAuthorized();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    await prisma.$executeRawUnsafe(
      `UPDATE opportunity_trackers 
       SET status = ?, 
           selfReportedOutcome = COALESCE(?, selfReportedOutcome),
           notes = COALESCE(?, notes),
           updatedAt = NOW()
       WHERE id = ?`,
      input.status,
      input.selfReportedOutcome || null,
      input.notes || null,
      input.trackerId
    );

    return { success: true, message: `Application stage updated to ${input.status.replace(/_/g, " ")}.` };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update stage." };
  }
}

/**
 * Admin Only: List dedicated Opportunity Managers
 */
export async function getOpportunityManagers() {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "admin" && (admin as any).role !== "super_admin")) {
      return { success: false, error: "Administrator rights required.", managers: [] };
    }

    const managers = (await prisma.$queryRawUnsafe(
      `SELECT id, name, email, membershipTier, role, isOpportunityManager, createdAt 
       FROM users 
       WHERE role = 'opportunity_manager' OR isOpportunityManager = 1 
       ORDER BY name ASC`
    ).catch(() => [])) as any[];

    return {
      success: true,
      managers: (managers || []).map((m: any) => ({
        id: m.id,
        name: m.name || "Member",
        email: m.email || "",
        tier: m.membershipTier || "standard",
        role: m.role,
        isOpportunityManager: Boolean(m.isOpportunityManager),
        createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : null,
      })),
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to get managers.", managers: [] };
  }
}

/**
 * Admin Only: Search members to assign as Opportunity Manager
 */
export async function searchUsersForManagerRole(query: string) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "admin" && (admin as any).role !== "super_admin")) {
      return { success: false, error: "Administrator rights required.", users: [] };
    }

    if (!query || query.trim().length < 2) {
      return { success: true, users: [] };
    }

    const term = `%${query.trim()}%`;
    const users = (await prisma.$queryRawUnsafe(
      `SELECT id, name, email, membershipTier, role, isOpportunityManager 
       FROM users 
       WHERE (name LIKE ? OR email LIKE ?)
       LIMIT 15`,
      term,
      term
    ).catch(() => [])) as any[];

    return {
      success: true,
      users: (users || []).map((u: any) => ({
        id: u.id,
        name: u.name || "Member",
        email: u.email,
        tier: u.membershipTier || "free",
        role: u.role,
        isOpportunityManager: Boolean(u.isOpportunityManager),
      })),
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Search failed.", users: [] };
  }
}

/**
 * Admin Only: Toggle Opportunity Manager role for a user
 */
export async function toggleOpportunityManagerRole(userId: number, isManager: boolean) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "admin" && (admin as any).role !== "super_admin")) {
      return { success: false, error: "Administrator rights required." };
    }

    await prisma.$executeRawUnsafe(
      `UPDATE users 
       SET isOpportunityManager = ?,
           role = CASE 
             WHEN ? = 1 AND role != 'admin' THEN 'opportunity_manager'
             WHEN ? = 0 AND role = 'opportunity_manager' THEN 'user'
             ELSE role 
           END
       WHERE id = ?`,
      isManager ? 1 : 0,
      isManager ? 1 : 0,
      isManager ? 1 : 0,
      userId
    );

    return {
      success: true,
      message: isManager
        ? "User successfully designated as Opportunity Manager."
        : "Opportunity Manager privileges revoked.",
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update manager role." };
  }
}
