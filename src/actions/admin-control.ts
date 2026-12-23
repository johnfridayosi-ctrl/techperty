"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdmin } from "@/lib/session";
import { ensureDatabaseSchema } from "@/lib/db-sync";
import {
  MasterDashboardKPIs,
  SupportTicket,
  SupportTicketResponse,
  AdminAuditLog,
  AdminRoleKey,
  ADMIN_ROLES,
  canAccessModule,
} from "@/lib/admin-constants";
import { revalidatePath } from "next/cache";

function safeJsonParse<T>(val: any, fallback: T): T {
  if (!val) return fallback;
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

// 1. Audit Log Recorder
export async function recordAuditLog(params: {
  actionType: AdminAuditLog["actionType"];
  category: string;
  targetEntity: string;
  details: string;
  ipAddress?: string;
}) {
  try {
    const admin = await getCurrentUser();
    await ensureDatabaseSchema();
    const adminId = admin?.id || 1;
    const adminName = admin?.name || "System Administrator";
    const adminEmail = admin?.email || "system@roxtech.org";
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    await prisma.$executeRawUnsafe(
      `INSERT INTO admin_audit_logs (id, adminId, adminName, adminEmail, actionType, category, targetEntity, details, ipAddress)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      adminId,
      adminName,
      adminEmail,
      params.actionType,
      params.category,
      params.targetEntity,
      params.details,
      params.ipAddress || "127.0.0.1"
    );
  } catch (err) {
    console.warn("[recordAuditLog note]", err);
  }
}

// 2. Fetch Master Dashboard KPIs (Section A - All 17 Required Metrics)
export async function getMasterDashboardKPIs(dateRange: string = "all"): Promise<MasterDashboardKPIs> {
  const user = await requireAdmin();
  await ensureDatabaseSchema();

  const isOwner = user.email === "johnosifriday@gmail.com" || user.email === "johnfridayosi@gmail.com";
  const hasFinanceAccess = canAccessModule(user.adminRole, "financial_records", isOwner);

  try {
    // 1. Total members
    const memberCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM users"
    ).catch(() => [])) as any[];
    const totalMembers = Number(memberCountRes?.[0]?.cnt || 0);

    // 2. Active members (signed in within last 30 days)
    const activeCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM users WHERE lastSignedIn >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
    ).catch(() => [])) as any[];
    const activeMembers = Number(activeCountRes?.[0]?.cnt || 0);

    // 3. New registrations (registered within last 30 days)
    const newRegCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM users WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
    ).catch(() => [])) as any[];
    const newRegistrations = Number(newRegCountRes?.[0]?.cnt || 0);

    // 4. Membership distribution by tier
    const tierDistRes = (await prisma.$queryRawUnsafe(
      "SELECT membershipTier, COUNT(*) as cnt FROM users GROUP BY membershipTier"
    ).catch(() => [])) as any[];
    const membershipDistribution: Record<string, number> = {};
    for (const r of tierDistRes) {
      const tier = r.membershipTier || "free";
      membershipDistribution[tier] = Number(r.cnt || 0);
    }

    // 5. Paid memberships
    const paidCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM subscriptions WHERE status = 'active'"
    ).catch(() => [])) as any[];
    const paidMemberships = Number(paidCountRes?.[0]?.cnt || 0);

    // 6. Subscription renewals
    const renewalCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM subscriptions WHERE status = 'active' AND expiresAt > NOW()"
    ).catch(() => [])) as any[];
    const subscriptionRenewals = Number(renewalCountRes?.[0]?.cnt || 0);

    // 7. Payment collections & 8. Refunds
    let paymentCollections = 0;
    let refunds = 0;
    let refundCount = 0;

    if (hasFinanceAccess) {
      const paymentSumRes = (await prisma.$queryRawUnsafe(
        "SELECT SUM(amount) as total FROM payments WHERE status IN ('success', 'test_success')"
      ).catch(() => [])) as any[];
      paymentCollections = Number(paymentSumRes?.[0]?.total || 0);

      const refundRes = (await prisma.$queryRawUnsafe(
        "SELECT SUM(amount) as total, COUNT(*) as cnt FROM payments WHERE status = 'refunded'"
      ).catch(() => [])) as any[];
      refunds = Number(refundRes?.[0]?.total || 0);
      refundCount = Number(refundRes?.[0]?.cnt || 0);
    }

    // 9. Points issued
    const pointsRes = (await prisma.$queryRawUnsafe(
      "SELECT SUM(points) as total FROM users"
    ).catch(() => [])) as any[];
    const pointsIssued = Number(pointsRes?.[0]?.total || 0);

    // 10. Rewards redeemed
    const redeemedRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM reward_claims"
    ).catch(() => [])) as any[];
    const rewardsRedeemed = Number(redeemedRes?.[0]?.cnt || 0);

    // 11. Referral performance
    const refCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM users WHERE referredBy IS NOT NULL"
    ).catch(() => [])) as any[];
    const totalReferrals = Number(refCountRes?.[0]?.cnt || 0);

    const topRefRes = (await prisma.$queryRawUnsafe(
      `SELECT u.name, u.email, u.referralCode, COUNT(r.id) as refCount
       FROM users u
       JOIN users r ON r.referredBy = u.referralCode
       WHERE u.referralCode IS NOT NULL
       GROUP BY u.id
       ORDER BY refCount DESC LIMIT 5`
    ).catch(() => [])) as any[];

    const topReferrers = topRefRes.map((r) => ({
      name: r.name || "Member",
      email: r.email || "",
      code: r.referralCode || "",
      count: Number(r.refCount || 0),
    }));

    // 12. Partner count
    const partnerCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM partners"
    ).catch(() => [])) as any[];
    const partnerCount = Number(partnerCountRes?.[0]?.cnt || 0);

    // 13. Opportunities published
    const oppCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM radar_opportunities WHERE status = 'active'"
    ).catch(() => [])) as any[];
    const opportunitiesPublished = Number(oppCountRes?.[0]?.cnt || 0);

    // 14. Academy enrolments
    const enrolCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM lms_enrollments"
    ).catch(() => [])) as any[];
    const academyEnrolments = Number(enrolCountRes?.[0]?.cnt || 0);

    // 15. Event registrations
    const classCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt FROM classes"
    ).catch(() => [])) as any[];
    const eventRegistrations = Number(classCountRes?.[0]?.cnt || 0);

    // 16. Marketplace activity
    const advertCountRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as total, SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as active FROM adverts"
    ).catch(() => [])) as any[];
    const cardOrdersRes = (await prisma.$queryRawUnsafe(
      "SELECT COUNT(*) as cnt, SUM(amountPaid) as vol FROM card_orders WHERE status = 'paid'"
    ).catch(() => [])) as any[];

    const marketplaceActivity = {
      totalAdverts: Number(advertCountRes?.[0]?.total || 0),
      activeAdverts: Number(advertCountRes?.[0]?.active || 0),
      cardOrdersCount: Number(cardOrdersRes?.[0]?.cnt || 0),
      cardOrdersVolume: Number(cardOrdersRes?.[0]?.vol || 0),
    };

    // 17. Support tickets
    const ticketStatsRes = (await prisma.$queryRawUnsafe(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as openCnt,
        SUM(CASE WHEN status IN ('in_progress', 'assigned', 'awaiting_response') THEN 1 ELSE 0 END) as inProgCnt,
        SUM(CASE WHEN status IN ('resolved', 'closed') THEN 1 ELSE 0 END) as resolvedCnt
       FROM support_tickets`
    ).catch(() => [])) as any[];

    const supportTickets = {
      total: Number(ticketStatsRes?.[0]?.total || 0),
      open: Number(ticketStatsRes?.[0]?.openCnt || 0),
      inProgress: Number(ticketStatsRes?.[0]?.inProgCnt || 0),
      resolved: Number(ticketStatsRes?.[0]?.resolvedCnt || 0),
    };

    return {
      totalMembers,
      activeMembers,
      newRegistrations,
      membershipDistribution,
      paidMemberships,
      subscriptionRenewals,
      paymentCollections,
      refunds,
      refundCount,
      pointsIssued,
      rewardsRedeemed,
      referralPerformance: {
        totalReferrals,
        topReferrers,
      },
      partnerCount,
      opportunitiesPublished,
      academyEnrolments,
      eventRegistrations,
      marketplaceActivity,
      supportTickets,
    };
  } catch (err) {
    console.error("[getMasterDashboardKPIs error]", err);
    return {
      totalMembers: 0,
      activeMembers: 0,
      newRegistrations: 0,
      membershipDistribution: {},
      paidMemberships: 0,
      subscriptionRenewals: 0,
      paymentCollections: 0,
      refunds: 0,
      refundCount: 0,
      pointsIssued: 0,
      rewardsRedeemed: 0,
      referralPerformance: { totalReferrals: 0, topReferrers: [] },
      partnerCount: 0,
      opportunitiesPublished: 0,
      academyEnrolments: 0,
      eventRegistrations: 0,
      marketplaceActivity: { totalAdverts: 0, activeAdverts: 0, cardOrdersCount: 0, cardOrdersVolume: 0 },
      supportTickets: { total: 0, open: 0, inProgress: 0, resolved: 0 },
    };
  }
}

// 3. Members Management
export async function getAdminMembersList(params?: {
  search?: string;
  role?: string;
  tier?: string;
  limit?: number;
}) {
  await requireAdmin();
  await ensureDatabaseSchema();

  try {
    let whereClause = "WHERE 1=1";
    const sqlParams: any[] = [];

    if (params?.search) {
      whereClause += " AND (name LIKE ? OR email LIKE ? OR referralCode LIKE ?)";
      const term = `%${params.search}%`;
      sqlParams.push(term, term, term);
    }

    if (params?.role && params.role !== "all") {
      whereClause += " AND (adminRole = ? OR role = ?)";
      sqlParams.push(params.role, params.role);
    }

    if (params?.tier && params.tier !== "all") {
      whereClause += " AND membershipTier = ?";
      sqlParams.push(params.tier);
    }

    const limit = params?.limit || 100;

    const rows = (await prisma.$queryRawUnsafe(
      `SELECT id, openId, name, email, role, adminRole, membershipTier, referralCode, points, isSuspended, suspensionReason, createdAt, lastSignedIn
       FROM users ${whereClause}
       ORDER BY createdAt DESC LIMIT ${limit}`,
      ...sqlParams
    ).catch(() => [])) as any[];

    return rows.map((u) => ({
      id: u.id,
      name: u.name || "Member",
      email: u.email || "",
      role: u.role || "user",
      adminRole: u.adminRole || (u.role === "admin" ? "admin" : "member"),
      membershipTier: u.membershipTier || "free",
      referralCode: u.referralCode || "",
      points: Number(u.points || 0),
      isSuspended: Boolean(u.isSuspended),
      suspensionReason: u.suspensionReason || null,
      createdAt: u.createdAt?.toString() || "",
      lastSignedIn: u.lastSignedIn?.toString() || "",
    }));
  } catch (err) {
    console.error("[getAdminMembersList error]", err);
    return [];
  }
}

// 4. Update Member Admin Role (RBAC) - Assign and save manager at every level
export async function updateMemberRole(userId: number, newRole: AdminRoleKey | "member", notes?: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

  // Only super_admin, platform admin, or platform owner can modify role assignments
  const isOwner = admin.email === "johnosifriday@gmail.com" || admin.email === "johnfridayosi@gmail.com";
  if (!isOwner && admin.adminRole !== "super_admin" && admin.role !== "admin") {
    return { success: false, error: "Only Super Administrators can assign or modify manager roles." };
  }

  try {
    const userRows = (await prisma.$queryRawUnsafe(
      "SELECT id, name, email, adminRole, role FROM users WHERE id = ? LIMIT 1",
      userId
    ).catch(() => [])) as any[];

    if (!userRows || userRows.length === 0) {
      return { success: false, error: "Target member not found." };
    }

    const prevRole = userRows[0].adminRole || "member";
    const targetUser = userRows[0];

    // Determine system role flag and opportunity manager flag
    const isSuperOrPlatformAdmin = newRole === "super_admin" || newRole === "admin";
    const isOppManager = newRole === "opportunity_manager";
    const sysRole = isSuperOrPlatformAdmin ? "admin" : isOppManager ? "opportunity_manager" : "user";

    await prisma.$executeRawUnsafe(
      "UPDATE users SET adminRole = ?, role = ?, isOpportunityManager = ? WHERE id = ?",
      newRole,
      sysRole,
      isOppManager ? 1 : 0,
      userId
    );

    // Get human readable label
    const roleDef = ADMIN_ROLES.find((r) => r.key === newRole);
    const roleLabel = roleDef ? `${roleDef.label} (Level ${roleDef.level})` : "Standard Member";

    await recordAuditLog({
      actionType: "permission_change",
      category: "Access Governance",
      targetEntity: `User #${userId} (${targetUser.name || targetUser.email})`,
      details: `Manager level updated from '${prevRole}' to '${roleLabel}'. Authorizer: ${admin.name || admin.email}. Notes: ${notes || "None"}.`,
    });

    revalidatePath("/admin");
    return {
      success: true,
      message: `Manager assignment saved: ${targetUser.name || targetUser.email} is now assigned as ${roleLabel}.`,
    };
  } catch (err: any) {
    console.error("[updateMemberRole error]", err);
    return { success: false, error: err.message || "Failed to update member role." };
  }
}

// 5. Suspend or Unsuspend Member Account
export async function toggleMemberSuspension(userId: number, isSuspended: boolean, reason?: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    try {
      const userRows = (await prisma.$queryRawUnsafe(
        "SELECT name, email, isSuspended FROM users WHERE id = ? LIMIT 1",
        userId
      ).catch(() => [])) as any[];

      if (!userRows || userRows.length === 0) {
        return { success: false, error: "Target member not found." };
      }

      await prisma.$executeRawUnsafe(
        "UPDATE users SET isSuspended = ?, suspensionReason = ? WHERE id = ?",
        isSuspended ? 1 : 0,
        isSuspended ? reason || "Administrative suspension" : null,
        userId
      );

      await recordAuditLog({
        actionType: "account_suspension",
        category: "Member Safety",
        targetEntity: `User #${userId} (${userRows[0].email})`,
        details: isSuspended
          ? `Account suspended. Reason: ${reason || "Policy violation"}`
          : "Account suspension lifted. Normal privileges restored.",
      });

      revalidatePath("/admin");
      return {
        success: true,
        message: isSuspended ? "Account has been suspended." : "Account has been activated.",
      };
    } catch (err: any) {
      console.error("[toggleMemberSuspension error]", err);
      return { success: false, error: err.message || "Failed to update suspension status." };
    }
  }

// 6. Adjust Member Points (with Audit Log)
export async function adjustMemberPoints(userId: number, pointsDelta: number, reason: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    if (!pointsDelta || pointsDelta === 0) {
      return { success: false, error: "Points adjustment cannot be zero." };
    }

    try {
      const userRows = (await prisma.$queryRawUnsafe(
        "SELECT name, email, points FROM users WHERE id = ? LIMIT 1",
        userId
      ).catch(() => [])) as any[];

      if (!userRows || userRows.length === 0) {
        return { success: false, error: "Member not found." };
      }

      const currentPoints = Number(userRows[0].points || 0);
      const newPoints = Math.max(0, currentPoints + pointsDelta);

      await prisma.$executeRawUnsafe(
        "UPDATE users SET points = ? WHERE id = ?",
        newPoints,
        userId
      );

      // Record in points_ledger if table exists
      await prisma.$executeRawUnsafe(
        `INSERT INTO points_ledger (userId, points, reason, createdAt)
       VALUES (?, ?, ?, NOW())`,
        userId,
        pointsDelta,
        `Admin Adjustment: ${reason}`
      ).catch(() => { });

      await recordAuditLog({
        actionType: "points_adjustment",
        category: "Wallet & Points",
        targetEntity: `User #${userId} (${userRows[0].email})`,
        details: `Points adjusted by ${pointsDelta > 0 ? `+${pointsDelta}` : pointsDelta}. Previous: ${currentPoints}, New: ${newPoints}. Reason: ${reason}`,
      });

      revalidatePath("/admin");
      return { success: true, message: `Points adjusted. New balance: ${newPoints} pts.` };
    } catch (err: any) {
      console.error("[adjustMemberPoints error]", err);
      return { success: false, error: err.message || "Failed to adjust points." };
    }
  }

// 7. Adjust Member Membership Tier
export async function adjustMemberTier(userId: number, newTier: string, reason: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    try {
      const userRows = (await prisma.$queryRawUnsafe(
        "SELECT name, email, membershipTier FROM users WHERE id = ? LIMIT 1",
        userId
      ).catch(() => [])) as any[];

      if (!userRows || userRows.length === 0) {
        return { success: false, error: "Member not found." };
      }

      const prevTier = userRows[0].membershipTier || "free";

      await prisma.$executeRawUnsafe(
        "UPDATE users SET membershipTier = ? WHERE id = ?",
        newTier,
        userId
      );

      await recordAuditLog({
        actionType: "membership_change",
        category: "Membership Lifecycle",
        targetEntity: `User #${userId} (${userRows[0].email})`,
        details: `Membership tier changed from '${prevTier}' to '${newTier}'. Reason: ${reason}`,
      });

      revalidatePath("/admin");
      return { success: true, message: `Membership tier updated to ${newTier}.` };
    } catch (err: any) {
      console.error("[adjustMemberTier error]", err);
      return { success: false, error: err.message || "Failed to update membership tier." };
    }
  }

// 8. Support Centre: Fetch Support Tickets (Section D)
export async function getAdminSupportTickets(params?: {
  status?: string;
  category?: string;
  search?: string;
}) {
  await requireAdmin();
  await ensureDatabaseSchema();

    try {
      let whereClause = "WHERE 1=1";
      const sqlParams: any[] = [];

      if (params?.status && params.status !== "all") {
        whereClause += " AND status = ?";
        sqlParams.push(params.status);
      }

      if (params?.category && params.category !== "all") {
        whereClause += " AND category = ?";
        sqlParams.push(params.category);
      }

      if (params?.search) {
        whereClause += " AND (ticketNumber LIKE ? OR subject LIKE ? OR userName LIKE ? OR userEmail LIKE ?)";
        const term = `%${params.search}%`;
        sqlParams.push(term, term, term, term);
      }

      const rows = (await prisma.$queryRawUnsafe(
        `SELECT * FROM support_tickets ${whereClause} ORDER BY createdAt DESC LIMIT 100`,
        ...sqlParams
      ).catch(() => [])) as any[];

      return rows.map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        userId: t.userId,
        userName: t.userName,
        userEmail: t.userEmail,
        category: t.category,
        priority: t.priority,
        status: t.status,
        subject: t.subject,
        message: t.message,
        assignedToAdminId: t.assignedToAdminId,
        assignedToAdminName: t.assignedToAdminName,
        responses: safeJsonParse<SupportTicketResponse[]>(t.responsesJson, []),
        createdAt: t.createdAt?.toString() || "",
        updatedAt: t.updatedAt?.toString() || "",
      })) as SupportTicket[];
    } catch (err) {
      console.error("[getAdminSupportTickets error]", err);
      return [];
    }
  }

// 9. Support Centre: Update Ticket (Assign, Escalate, Respond, Resolve, Close)
export async function updateSupportTicket(ticketId: string, action: "assign" | "escalate" | "respond" | "resolve" | "close", payload: any) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    try {
      const ticketRows = (await prisma.$queryRawUnsafe(
        "SELECT * FROM support_tickets WHERE id = ? OR ticketNumber = ? LIMIT 1",
        ticketId,
        ticketId
      ).catch(() => [])) as any[];

      if (!ticketRows || ticketRows.length === 0) {
        return { success: false, error: "Support ticket not found." };
      }

      const t = ticketRows[0];
      const existingResponses = safeJsonParse<SupportTicketResponse[]>(t.responsesJson, []);

      let newStatus = t.status;
      let newPriority = t.priority;
      let newAssignedId = t.assignedToAdminId;
      let newAssignedName = t.assignedToAdminName;

      if (action === "assign") {
        newAssignedId = payload.adminId || admin.id;
        newAssignedName = payload.adminName || admin.name || "Admin";
        newStatus = "assigned";
      } else if (action === "escalate") {
        newPriority = "urgent";
      } else if (action === "respond") {
        const responseEntry: SupportTicketResponse = {
          id: `resp-${Date.now()}`,
          senderId: admin.id,
          senderName: admin.name || "Support Officer",
          senderRole: admin.adminRole || "Support",
          message: payload.message,
          isInternalNote: Boolean(payload.isInternalNote),
          createdAt: new Date().toISOString(),
        };
        existingResponses.push(responseEntry);
        newStatus = payload.isInternalNote ? t.status : "awaiting_response";
      } else if (action === "resolve") {
        newStatus = "resolved";
      } else if (action === "close") {
        newStatus = "closed";
      }

      await prisma.$executeRawUnsafe(
        `UPDATE support_tickets
       SET status = ?, priority = ?, assignedToAdminId = ?, assignedToAdminName = ?, responsesJson = ?, updatedAt = NOW()
       WHERE id = ?`,
        newStatus,
        newPriority,
        newAssignedId,
        newAssignedName,
        JSON.stringify(existingResponses),
        t.id
      );

      await recordAuditLog({
        actionType: "ticket_resolution",
        category: "Customer Support",
        targetEntity: `Ticket #${t.ticketNumber} (${t.subject})`,
        details: `Action: ${action.toUpperCase()}. Status updated to '${newStatus}'.`,
      });

      revalidatePath("/admin");
      return { success: true, message: `Ticket ${action} executed successfully.` };
    } catch (err: any) {
      console.error("[updateSupportTicket error]", err);
      return { success: false, error: err.message || "Failed to update ticket." };
    }
  }

// 10. Audit Logs: Fetch Audit Logs (Section F)
export async function getAdminAuditLogs(params?: {
  category?: string;
  actionType?: string;
  limit?: number;
}) {
  await requireAdmin();
  await ensureDatabaseSchema();

    try {
      let whereClause = "WHERE 1=1";
      const sqlParams: any[] = [];

      if (params?.category && params.category !== "all") {
        whereClause += " AND category = ?";
        sqlParams.push(params.category);
      }

      if (params?.actionType && params.actionType !== "all") {
        whereClause += " AND actionType = ?";
        sqlParams.push(params.actionType);
      }

      const limit = params?.limit || 150;

      const rows = (await prisma.$queryRawUnsafe(
        `SELECT * FROM admin_audit_logs ${whereClause} ORDER BY createdAt DESC LIMIT ${limit}`,
        ...sqlParams
      ).catch(() => [])) as any[];

      return rows.map((a) => ({
        id: a.id,
        adminId: a.adminId,
        adminName: a.adminName,
        adminEmail: a.adminEmail,
        actionType: a.actionType,
        category: a.category,
        targetEntity: a.targetEntity,
        details: a.details,
        ipAddress: a.ipAddress,
        createdAt: a.createdAt?.toString() || "",
      })) as AdminAuditLog[];
    } catch (err) {
      console.error("[getAdminAuditLogs error]", err);
      return [];
    }
  }

// 11. Reporting & Data Exports (Section E)
export async function getAdminReportData(reportType: "financial" | "partners" | "growth", dateRange: string = "all") {
  await requireAdmin();
  await ensureDatabaseSchema();

    try {
      if (reportType === "financial") {
        const rows = (await prisma.$queryRawUnsafe(
          `SELECT p.id, p.amount, p.status, p.reference, p.paystackReference, p.createdAt, u.name as userName, u.email as userEmail
         FROM payments p
         LEFT JOIN users u ON u.id = p.userId
         ORDER BY p.createdAt DESC LIMIT 300`
        ).catch(() => [])) as any[];

        const data = rows.map((r) => ({
          id: r.id,
          date: r.createdAt?.toString() || "",
          reference: r.paystackReference || r.reference || "N/A",
          userName: r.userName || "Customer",
          userEmail: r.userEmail || "",
          amount: Number(r.amount || 0),
          status: r.status,
        }));

        // Generate CSV string
        const headers = ["Payment ID", "Date", "Reference", "Customer Name", "Customer Email", "Amount (NGN)", "Status"];
        const csvLines = [headers.join(",")];
        for (const d of data) {
          csvLines.push(
            `"${d.id}","${d.date}","${d.reference}","${d.userName}","${d.userEmail}","${d.amount}","${d.status}"`
          );
        }

        return {
          success: true,
          reportType,
          data,
          csv: csvLines.join("\n"),
        };
      }

      if (reportType === "partners") {
        const rows = (await prisma.$queryRawUnsafe(
          `SELECT id, businessName, businessCategory, location, discountOffer, status, rating, totalRedemptions, createdAt
         FROM partners ORDER BY totalRedemptions DESC LIMIT 300`
        ).catch(() => [])) as any[];

        const data = rows.map((p) => ({
          id: p.id,
          businessName: p.businessName,
          category: p.businessCategory,
          location: p.location,
          discountOffer: p.discountOffer,
          status: p.status,
          rating: Number(p.rating || 5.0),
          redemptions: Number(p.totalRedemptions || 0),
        }));

        const headers = ["Partner ID", "Business Name", "Category", "Location", "Perk Offer", "Status", "Rating", "Total Redemptions"];
        const csvLines = [headers.join(",")];
        for (const d of data) {
          csvLines.push(
            `"${d.id}","${d.businessName}","${d.category}","${d.location}","${d.discountOffer}","${d.status}","${d.rating}","${d.redemptions}"`
          );
        }

        return {
          success: true,
          reportType,
          data,
          csv: csvLines.join("\n"),
        };
      }

      // Default: Membership Growth
      const rows = (await prisma.$queryRawUnsafe(
        `SELECT id, name, email, membershipTier, adminRole, points, isSuspended, createdAt, lastSignedIn
       FROM users ORDER BY createdAt DESC LIMIT 500`
      ).catch(() => [])) as any[];

      const data = rows.map((u) => ({
        id: u.id,
        name: u.name || "Member",
        email: u.email || "",
        tier: u.membershipTier || "free",
        role: u.adminRole || "member",
        points: Number(u.points || 0),
        status: u.isSuspended ? "Suspended" : "Active",
        createdAt: u.createdAt?.toString() || "",
        lastSignedIn: u.lastSignedIn?.toString() || "",
      }));

      const headers = ["User ID", "Name", "Email", "Membership Tier", "Role", "Points", "Status", "Joined Date", "Last Active"];
      const csvLines = [headers.join(",")];
      for (const d of data) {
        csvLines.push(
          `"${d.id}","${d.name}","${d.email}","${d.tier}","${d.role}","${d.points}","${d.status}","${d.createdAt}","${d.lastSignedIn}"`
        );
      }

      return {
        success: true,
        reportType,
        data,
        csv: csvLines.join("\n"),
      };
    } catch (err: any) {
      console.error("[getAdminReportData error]", err);
      return { success: false, error: err.message || "Failed to generate report." };
    }
  }

// 12. System Settings
export async function getAdminSystemSettings() {
  await requireAdmin();
  await ensureDatabaseSchema();

    try {
      const rows = (await prisma.$queryRawUnsafe(
        "SELECT * FROM admin_system_settings"
      ).catch(() => [])) as any[];

      const settings: Record<string, { value: string; desc: string; updatedBy: string }> = {};
      for (const r of rows) {
        settings[r.settingKey] = {
          value: r.settingValue,
          desc: r.description || "",
          updatedBy: r.updatedBy || "System",
        };
      }
      return settings;
    } catch (err) {
      console.error("[getAdminSystemSettings error]", err);
      return {};
    }
  }

export async function updateAdminSystemSettings(settings: Record<string, string>) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    try {
      for (const [key, value] of Object.entries(settings)) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO admin_system_settings (settingKey, settingValue, updatedBy)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE settingValue = VALUES(settingValue), updatedBy = VALUES(updatedBy)`,
          key,
          value,
          admin.name || "Super Admin"
        );
      }

      await recordAuditLog({
        actionType: "system_setting_update",
        category: "Platform Configuration",
        targetEntity: "Global System Settings",
        details: `Updated settings keys: ${Object.keys(settings).join(", ")}.`,
      });

      revalidatePath("/admin");
      return { success: true, message: "System settings updated successfully." };
    } catch (err: any) {
      console.error("[updateAdminSystemSettings error]", err);
      return { success: false, error: err.message || "Failed to save settings." };
    }
  }

// 13. Financial Records & Wallet Ledger Suite
export async function getAdminFinancialRecords() {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    const isOwner = admin.email === "johnosifriday@gmail.com" || admin.email === "johnfridayosi@gmail.com";
    if (!canAccessModule(admin.adminRole, "financial_records", isOwner)) {
      throw new Error("Access denied: You do not have permission to view private financial records.");
    }

    try {
      const [payments, subscriptions, wallets, plans] = await Promise.all([
        prisma.$queryRawUnsafe(`
        SELECT p.id, p.userId, p.amount, p.currency, p.status, p.reference, p.paystackReference, p.metadata, p.createdAt,
               u.name as userName, u.email as userEmail, u.membershipTier
        FROM payments p
        LEFT JOIN users u ON u.id = p.userId
        ORDER BY p.createdAt DESC LIMIT 150
      `).catch(() => []) as Promise<any[]>,

        prisma.$queryRawUnsafe(`
        SELECT s.id, s.userId, s.planId, s.status, s.currentPeriodStart, s.currentPeriodEnd, s.cancelAtPeriodEnd, s.createdAt,
               u.name as userName, u.email as userEmail, mp.name as planName, mp.slug as planSlug
        FROM subscriptions s
        LEFT JOIN users u ON u.id = s.userId
        LEFT JOIN membership_plans mp ON mp.id = s.planId
        ORDER BY s.createdAt DESC LIMIT 150
      `).catch(() => []) as Promise<any[]>,

        prisma.$queryRawUnsafe(`
        SELECT w.id, w.userId, w.balance, w.commissionBalance, w.totalCommissionEarned, w.totalWithdrawn, w.pendingWithdrawal,
               w.bankName, w.accountNumber, w.accountName, w.updatedAt,
               u.name as userName, u.email as userEmail, u.membershipTier
        FROM wallets w
        LEFT JOIN users u ON u.id = w.userId
        ORDER BY w.balance DESC LIMIT 150
      `).catch(() => []) as Promise<any[]>,

        prisma.$queryRawUnsafe(`
        SELECT id, name, slug, priceMonthly, priceAnnual, active, currency
        FROM membership_plans ORDER BY priceMonthly ASC
      `).catch(() => []) as Promise<any[]>,
      ]);

      // Calculate totals
      const totalCollected = payments
        .filter((p) => p.status === "success")
        .reduce((acc, p) => acc + Number(p.amount || 0), 0);

      const totalRefunded = payments
        .filter((p) => p.status === "refunded")
        .reduce((acc, p) => acc + Number(p.amount || 0), 0);

      const totalWalletBalance = wallets.reduce((acc, w) => acc + Number(w.balance || 0), 0);
      const totalCommissionsOwed = wallets.reduce((acc, w) => acc + Number(w.commissionBalance || 0), 0);

      return {
        success: true,
        stats: {
          totalCollected,
          totalRefunded,
          totalWalletBalance,
          totalCommissionsOwed,
          activeSubscriptionsCount: subscriptions.filter((s) => s.status === "active").length,
        },
        payments: payments.map((p) => ({
          id: p.id,
          userId: p.userId,
          userName: p.userName || "Customer",
          userEmail: p.userEmail || "",
          membershipTier: p.membershipTier || "free",
          amount: Number(p.amount || 0),
          currency: p.currency || "NGN",
          status: p.status,
          reference: p.paystackReference || p.reference || "N/A",
          createdAt: p.createdAt?.toString() || "",
        })),
        subscriptions: subscriptions.map((s) => ({
          id: s.id,
          userId: s.userId,
          userName: s.userName || "Member",
          userEmail: s.userEmail || "",
          planName: s.planName || "Membership",
          status: s.status,
          currentPeriodStart: s.currentPeriodStart?.toString() || "",
          currentPeriodEnd: s.currentPeriodEnd?.toString() || "",
          cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
          createdAt: s.createdAt?.toString() || "",
        })),
        wallets: wallets.map((w) => ({
          id: w.id,
          userId: w.userId,
          userName: w.userName || "Member",
          userEmail: w.userEmail || "",
          membershipTier: w.membershipTier || "free",
          balance: Number(w.balance || 0),
          commissionBalance: Number(w.commissionBalance || 0),
          totalCommissionEarned: Number(w.totalCommissionEarned || 0),
          totalWithdrawn: Number(w.totalWithdrawn || 0),
          pendingWithdrawal: Number(w.pendingWithdrawal || 0),
          bankName: w.bankName,
          accountNumber: w.accountNumber,
          accountName: w.accountName,
          updatedAt: w.updatedAt?.toString() || "",
        })),
        plans: plans.map((pl) => ({
          id: pl.id,
          name: pl.name,
          slug: pl.slug,
          priceMonthly: Number(pl.priceMonthly || 0),
          priceAnnual: Number(pl.priceAnnual || 0),
          active: Boolean(pl.active),
          currency: pl.currency || "NGN",
        })),
      };
    } catch (err: any) {
      console.error("[getAdminFinancialRecords error]", err);
      return { success: false, error: err.message || "Failed to retrieve financial records" };
    }
  }

// 14. Record Financial Refund / Reversal
export async function recordAdminRefund(paymentId: number, reason: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    const isOwner = admin.email === "johnosifriday@gmail.com" || admin.email === "johnfridayosi@gmail.com";
    if (!canAccessModule(admin.adminRole, "financial_records", isOwner)) {
      return { success: false, error: "Unauthorized: Only finance administrators can execute payment refunds." };
    }

    try {
      const paymentRows = (await prisma.$queryRawUnsafe(
        "SELECT * FROM payments WHERE id = ? LIMIT 1",
        paymentId
      ).catch(() => [])) as any[];

      if (!paymentRows || paymentRows.length === 0) {
        return { success: false, error: "Payment record not found." };
      }

      const p = paymentRows[0];
      if (p.status === "refunded") {
        return { success: false, error: "This payment is already marked as refunded." };
      }

      await prisma.$executeRawUnsafe(
        "UPDATE payments SET status = 'refunded' WHERE id = ?",
        paymentId
      );

      await recordAuditLog({
        actionType: "financial_adjustment",
        category: "Finance & Payments",
        targetEntity: `Payment #${paymentId} (${p.paystackReference || p.reference})`,
        details: `Refunded ₦${Number(p.amount).toLocaleString()}. Reason: ${reason}. Authorizer: ${admin.name || admin.email}.`,
      });

      revalidatePath("/admin");
      return { success: true, message: `Payment #${paymentId} successfully marked as refunded.` };
    } catch (err: any) {
      console.error("[recordAdminRefund error]", err);
      return { success: false, error: err.message || "Failed to process refund." };
    }
  }

// 15. Adjust Member Wallet Balance
export async function adjustMemberWalletBalance(userId: number, amountDelta: number, reason: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    const isOwner = admin.email === "johnosifriday@gmail.com" || admin.email === "johnfridayosi@gmail.com";
    if (!canAccessModule(admin.adminRole, "wallet_ledger", isOwner)) {
      return { success: false, error: "Unauthorized: Wallet balance adjustment requires financial administration permissions." };
    }

    try {
      await prisma.$executeRawUnsafe(
        `INSERT INTO wallets (userId, balance, commissionBalance)
       VALUES (?, ?, 0)
       ON DUPLICATE KEY UPDATE balance = GREATEST(0, balance + ?)`,
        userId,
        Math.max(0, amountDelta),
        amountDelta
      );

      await recordAuditLog({
        actionType: "financial_adjustment",
        category: "Wallet Ledger",
        targetEntity: `User #${userId} Wallet`,
        details: `Wallet balance adjusted by ₦${amountDelta.toLocaleString()}. Reason: ${reason}.`,
      });

      revalidatePath("/admin");
      return { success: true, message: `Wallet balance adjusted by ₦${amountDelta.toLocaleString()}.` };
    } catch (err: any) {
      console.error("[adjustMemberWalletBalance error]", err);
      return { success: false, error: err.message || "Failed to adjust wallet balance." };
    }
  }

// 16. Mentors & Mentorship Bookings Admin
export async function getAdminMentorsList() {
  await requireAdmin();
  await ensureDatabaseSchema();

    try {
      const [mentors, bookings] = await Promise.all([
        prisma.$queryRawUnsafe("SELECT * FROM lms_mentors ORDER BY rating DESC").catch(() => []) as Promise<any[]>,
        prisma.$queryRawUnsafe(`
        SELECT mb.*, u.name as memberName, u.email as memberEmail, u.membershipTier
        FROM lms_mentor_bookings mb
        LEFT JOIN users u ON u.id = mb.userId
        ORDER BY mb.createdAt DESC LIMIT 100
      `).catch(() => []) as Promise<any[]>,
      ]);

      return {
        success: true,
        mentors: mentors.map((m) => ({
          id: m.id,
          name: m.name,
          title: m.title,
          organization: m.organization,
          biography: m.biography,
          rating: Number(m.rating || 5.0),
          availability: m.availability,
          pricing: m.pricing,
          expertise: safeJsonParse<string[]>(m.expertiseJson, []),
          services: safeJsonParse<any[]>(m.servicesJson, []),
        })),
        bookings: bookings.map((b) => ({
          id: b.id,
          userId: b.userId,
          memberName: b.memberName || "Member",
          memberEmail: b.memberEmail || "",
          mentorId: b.mentorId,
          mentorName: b.mentorName,
          service: b.service,
          date: b.date,
          timeSlot: b.timeSlot,
          agenda: b.agenda,
          status: b.status,
          contactChannel: b.contactChannel,
          createdAt: b.createdAt?.toString() || "",
        })),
      };
    } catch (err: any) {
      console.error("[getAdminMentorsList error]", err);
      return { success: false, mentors: [], bookings: [] };
    }
  }

export async function updateMentorshipBookingStatus(bookingId: string, status: "confirmed" | "completed" | "cancelled", notes?: string) {
  const admin = await requireAdmin();
  await ensureDatabaseSchema();

    try {
      await prisma.$executeRawUnsafe(
        "UPDATE lms_mentor_bookings SET status = ? WHERE id = ?",
        status,
        bookingId
      );

      await recordAuditLog({
        actionType: "system_setting_update",
        category: "Learning Academy",
        targetEntity: `Mentorship Booking #${bookingId}`,
        details: `Status set to ${status}. Notes: ${notes || "None"}. Updated by ${admin.name || admin.email}.`,
      });

      revalidatePath("/admin");
      return { success: true, message: `Booking status updated to ${status}.` };
    } catch (err: any) {
      console.error("[updateMentorshipBookingStatus error]", err);
      return { success: false, error: err.message || "Failed to update booking status." };
    }
  }
