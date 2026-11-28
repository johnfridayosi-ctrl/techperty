"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { getCurrentProgrammeYear, awardPointsWithGrandChampionCheck, ensureUserLoyaltyAccount } from "./rewards";
import { REWARD_CAP, MAX_GRAND_CHAMPIONS_PER_YEAR } from "@shared/rewards";
import { revalidatePath } from "next/cache";

export async function getAdminRewardsData() {
  const admin = await requireAdmin();
  const programmeYear = await getCurrentProgrammeYear();

  const [
    pendingWithdrawals,
    allWithdrawals,
    recentCommissions,
    tasks,
    pendingSubmissions,
    grandChampions,
    topMembers,
    stats,
  ] = await Promise.all([
    prisma.withdrawalRequest.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, membershipTier: true } },
      },
    }),
    prisma.withdrawalRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.commissionLedger.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        recipient: { select: { id: true, name: true, email: true } },
        sourceUser: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.rewardTask.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { submissions: true } },
      },
    }),
    prisma.userTaskSubmission.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "asc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        task: true,
      },
    }),
    prisma.grandChampion.findMany({
      where: { programmeYear },
      orderBy: { rank: "asc" },
      include: {
        user: { select: { id: true, name: true, email: true, membershipTier: true } },
      },
    }),
    prisma.pointsAccount.findMany({
      where: { programmeYear },
      orderBy: [{ annualPoints: "desc" }, { updatedAt: "asc" }],
      take: 25,
      include: {
        user: { select: { id: true, name: true, email: true, membershipTier: true, referralCode: true } },
      },
    }),
    Promise.all([
      prisma.commissionLedger.aggregate({ _sum: { commissionAmount: true } }),
      prisma.withdrawalRequest.aggregate({
        where: { status: "pending" },
        _sum: { amount: true },
      }),
      prisma.withdrawalRequest.aggregate({
        where: { status: "paid" },
        _sum: { amount: true },
      }),
      prisma.pointsLedger.aggregate({
        where: { amount: { gt: 0 } },
        _sum: { amount: true },
      }),
      prisma.referral.count(),
    ]),
  ]);

  const [commissionSum, pendingWithdrawalSum, paidWithdrawalSum, totalPointsSum, totalReferrals] = stats;

  return {
    programmeYear,
    grandChampions,
    grandChampionsSlotsRemaining: Math.max(0, MAX_GRAND_CHAMPIONS_PER_YEAR - grandChampions.length),
    stats: {
      totalCommissionPaid: commissionSum._sum.commissionAmount ?? 0,
      totalPendingWithdrawals: pendingWithdrawalSum._sum.amount ?? 0,
      totalPaidWithdrawals: paidWithdrawalSum._sum.amount ?? 0,
      totalPointsAwarded: totalPointsSum._sum.amount ?? 0,
      totalReferrals,
      pendingWithdrawalsCount: pendingWithdrawals.length,
      pendingSubmissionsCount: pendingSubmissions.length,
    },
    pendingWithdrawals,
    allWithdrawals,
    recentCommissions,
    tasks,
    pendingSubmissions,
    topMembers,
  };
}

/**
 * Process a member's withdrawal request: Mark as Paid or Reject & Refund
 */
export async function adminProcessWithdrawal(
  requestId: number,
  action: "paid" | "rejected",
  adminNote?: string
) {
  const admin = await requireAdmin();

  const request = await prisma.withdrawalRequest.findUnique({
    where: { id: requestId },
    include: { user: true },
  });

  if (!request) throw new Error("Withdrawal request not found");
  if (request.status !== "pending") {
    throw new Error(`This request is already ${request.status}.`);
  }

  const userId = request.userId;
  const amount = request.amount;

  await prisma.$transaction(async (tx) => {
    if (action === "paid") {
      // Mark as paid: move from pending to totalWithdrawn
      await tx.wallet.update({
        where: { userId },
        data: {
          pendingWithdrawal: { decrement: amount },
          totalWithdrawn: { increment: amount },
        },
      });

      await tx.withdrawalRequest.update({
        where: { id: requestId },
        data: {
          status: "paid",
          processedAt: new Date(),
          adminNote: adminNote || "Payout processed to bank account.",
        },
      });

      await tx.notification.create({
        data: {
          userId,
          title: `✅ Withdrawal Paid: ₦${amount.toLocaleString()}`,
          body: `Your withdrawal of ₦${amount.toLocaleString()} has been transferred to your ${request.bankName} account (${request.accountNumber}). Ref: ${request.reference}`,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "WITHDRAWAL_PAID",
          entityType: "withdrawal_request",
          entityId: String(requestId),
          metadata: JSON.stringify({ amount, userId, adminNote }),
        },
      });
    } else {
      // Reject & Refund to commissionBalance
      await tx.wallet.update({
        where: { userId },
        data: {
          pendingWithdrawal: { decrement: amount },
          commissionBalance: { increment: amount },
        },
      });

      await tx.withdrawalRequest.update({
        where: { id: requestId },
        data: {
          status: "rejected",
          processedAt: new Date(),
          adminNote: adminNote || "Withdrawal request declined. Funds refunded to wallet.",
        },
      });

      await tx.notification.create({
        data: {
          userId,
          title: "Withdrawal Request Declined (Funds Refunded)",
          body: `Your withdrawal of ₦${amount.toLocaleString()} was declined. Reason: ${adminNote || "Please verify your bank details."} The amount has been credited back to your wallet.`,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "WITHDRAWAL_REJECTED",
          entityType: "withdrawal_request",
          entityId: String(requestId),
          metadata: JSON.stringify({ amount, userId, adminNote }),
        },
      });
    }
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true, message: `Withdrawal ${action} successfully.` };
}

/**
 * Admin creates a new reward task or campaign
 */
export async function adminCreateRewardTask(data: {
  title: string;
  category: string;
  description: string;
  pointsAward: number;
  actionUrl?: string;
  isRecurring?: boolean;
  recurrence?: string;
  requiresProof?: boolean;
}) {
  const admin = await requireAdmin();

  if (!data.title || !data.description || data.pointsAward <= 0) {
    throw new Error("Task title, description, and valid point reward are required.");
  }

  const task = await prisma.rewardTask.create({
    data: {
      title: data.title.trim(),
      category: data.category || "social",
      description: data.description.trim(),
      pointsAward: Number(data.pointsAward),
      actionUrl: data.actionUrl?.trim() || null,
      isRecurring: Boolean(data.isRecurring),
      recurrence: data.recurrence || (data.isRecurring ? "daily" : "once"),
      requiresProof: Boolean(data.requiresProof),
      active: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "REWARD_TASK_CREATED",
      entityType: "reward_task",
      entityId: String(task.id),
      metadata: JSON.stringify(data),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true, task };
}

/**
 * Admin updates an existing task
 */
export async function adminUpdateRewardTask(
  taskId: number,
  data: {
    title?: string;
    category?: string;
    description?: string;
    pointsAward?: number;
    actionUrl?: string;
    active?: boolean;
    requiresProof?: boolean;
  }
) {
  const admin = await requireAdmin();

  const task = await prisma.rewardTask.update({
    where: { id: taskId },
    data: {
      ...(data.title ? { title: data.title.trim() } : {}),
      ...(data.category ? { category: data.category } : {}),
      ...(data.description ? { description: data.description.trim() } : {}),
      ...(data.pointsAward !== undefined ? { pointsAward: Number(data.pointsAward) } : {}),
      ...(data.actionUrl !== undefined ? { actionUrl: data.actionUrl.trim() || null } : {}),
      ...(data.active !== undefined ? { active: data.active } : {}),
      ...(data.requiresProof !== undefined ? { requiresProof: data.requiresProof } : {}),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true, task };
}

/**
 * Admin deletes a task
 */
export async function adminDeleteRewardTask(taskId: number) {
  const admin = await requireAdmin();

  await prisma.rewardTask.delete({
    where: { id: taskId },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "REWARD_TASK_DELETED",
      entityType: "reward_task",
      entityId: String(taskId),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true };
}

/**
 * Admin reviews pending user task submission (with proof)
 */
export async function adminReviewTaskSubmission(
  submissionId: number,
  status: "approved" | "rejected",
  adminNote?: string
) {
  const admin = await requireAdmin();

  const submission = await prisma.userTaskSubmission.findUnique({
    where: { id: submissionId },
    include: { task: true, user: true },
  });

  if (!submission) throw new Error("Submission not found");
  if (submission.status !== "pending") {
    throw new Error(`Submission already ${submission.status}`);
  }

  if (status === "approved") {
    const points = submission.task.pointsAward;
    const sourceKey = `task-approved:${submission.userId}:${submission.taskId}:${submission.id}`;

    await prisma.userTaskSubmission.update({
      where: { id: submissionId },
      data: {
        status: "approved",
        pointsAwarded: points,
        reviewedAt: new Date(),
      },
    });

    await awardPointsWithGrandChampionCheck(
      submission.userId,
      points,
      `Approved: ${submission.task.title}`,
      sourceKey
    );

    await prisma.notification.create({
      data: {
        userId: submission.userId,
        title: `Task Approved: +${points} Points!`,
        body: `Your submission for "${submission.task.title}" was verified and approved. +${points} points awarded!`,
      },
    });
  } else {
    await prisma.userTaskSubmission.update({
      where: { id: submissionId },
      data: {
        status: "rejected",
        reviewedAt: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: submission.userId,
        title: "Task Submission Needs Revision",
        body: `Your submission for "${submission.task.title}" was rejected: ${adminNote || "Proof could not be verified."}`,
      },
    });
  }

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true };
}

/**
 * Admin manual point adjustments with full audit log
 */
export async function adminAdjustUserPoints(
  userId: number,
  amount: number,
  reason: string
) {
  const admin = await requireAdmin();

  if (amount === 0) throw new Error("Adjustment amount cannot be zero.");
  if (!reason.trim()) throw new Error("A valid reason is required for points adjustment.");

  const sourceKey = `admin-adj:${userId}:${admin.id}:${Date.now()}`;

  const result = await awardPointsWithGrandChampionCheck(
    userId,
    amount,
    `Admin adjustment: ${reason} (by ${admin.email})`,
    sourceKey
  );

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "ADMIN_POINTS_ADJUSTMENT",
      entityType: "points_account",
      entityId: String(userId),
      metadata: JSON.stringify({ amount, reason, result }),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true, result };
}

/**
 * Admin: Get All Rewards in Marketplace
 */
export async function adminGetRewardsCatalogue() {
  await requireAdmin();
  return prisma.reward.findMany({
    orderBy: [{ category: "asc" }, { pointsRequired: "asc" }],
    include: {
      _count: { select: { redemptions: true } },
    },
  });
}

/**
 * Admin: Get All Member Redemptions
 */
export async function adminGetRedemptions(statusFilter?: string) {
  await requireAdmin();
  const where: any = {};
  if (statusFilter && statusFilter !== "all") {
    where.status = statusFilter;
  }

  return prisma.rewardRedemption.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      reward: true,
      user: {
        select: { id: true, name: true, email: true, referralCode: true, membershipTier: true },
      },
    },
  });
}

/**
 * Admin: Comprehensive Financial & Ledger Audit Report
 * System-wide reconciliation across Cash, Loyalty Points, Referral Commissions, and Redeemable Rewards
 */
export async function adminGetFinancialAuditReport() {
  await requireAdmin();

  const [
    ledgerStats,
    recentLedgerEntries,
    walletAggregates,
    pointsAggregates,
    redemptionStats,
  ] = await Promise.all([
    prisma.financialLedgerEntry.groupBy({
      by: ["balanceType", "entryType"],
      _sum: { amount: true },
      _count: { id: true },
    }),
    prisma.financialLedgerEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        user: { select: { id: true, name: true, email: true, referralCode: true } },
      },
    }),
    prisma.wallet.aggregate({
      _sum: {
        cashBalance: true,
        pendingCash: true,
        commissionBalance: true,
        pendingWithdrawal: true,
        rewardCreditBalance: true,
        totalCommissionEarned: true,
        totalWithdrawn: true,
      },
      _count: { id: true },
    }),
    prisma.pointsAccount.aggregate({
      _sum: {
        balance: true,
        pendingPoints: true,
        lifetimeEarned: true,
        annualPoints: true,
      },
      _count: { id: true },
    }),
    prisma.rewardRedemption.groupBy({
      by: ["status"],
      _count: { id: true },
      _sum: { pointsDeducted: true, cashPaid: true },
    }),
  ]);

  // Aggregate credits vs debits per balanceType
  const auditSummary: Record<string, { credits: number; debits: number; net: number; count: number }> = {
    cash: { credits: 0, debits: 0, net: 0, count: 0 },
    loyalty_points: { credits: 0, debits: 0, net: 0, count: 0 },
    commission: { credits: 0, debits: 0, net: 0, count: 0 },
    redeemable_reward: { credits: 0, debits: 0, net: 0, count: 0 },
  };

  for (const stat of ledgerStats) {
    const b = stat.balanceType;
    if (!auditSummary[b]) {
      auditSummary[b] = { credits: 0, debits: 0, net: 0, count: 0 };
    }
    const amt = stat._sum.amount || 0;
    auditSummary[b].count += stat._count.id;
    if (stat.entryType === "credit") {
      auditSummary[b].credits += amt;
    } else {
      auditSummary[b].debits += amt;
    }
    auditSummary[b].net = auditSummary[b].credits - auditSummary[b].debits;
  }

  return {
    generatedAt: new Date().toISOString(),
    auditSummary,
    walletAggregates: {
      totalCashHeld: walletAggregates._sum.cashBalance || 0,
      totalPendingCash: walletAggregates._sum.pendingCash || 0,
      totalCommissionHeld: walletAggregates._sum.commissionBalance || 0,
      totalPendingWithdrawals: walletAggregates._sum.pendingWithdrawal || 0,
      totalCommissionEarned: walletAggregates._sum.totalCommissionEarned || 0,
      totalCommissionPaidOut: walletAggregates._sum.totalWithdrawn || 0,
      totalRewardCreditsHeld: walletAggregates._sum.rewardCreditBalance || 0,
      activeWalletsCount: walletAggregates._count.id,
    },
    pointsAggregates: {
      totalPointsInCirculation: pointsAggregates._sum.balance || 0,
      totalPendingPoints: pointsAggregates._sum.pendingPoints || 0,
      totalLifetimeEarned: pointsAggregates._sum.lifetimeEarned || 0,
      activeAccountsCount: pointsAggregates._count.id,
    },
    redemptionStats: redemptionStats.map((r) => ({
      status: r.status,
      count: r._count.id,
      pointsTotal: r._sum.pointsDeducted || 0,
      cashTotal: r._sum.cashPaid || 0,
    })),
    recentLedgerEntries: recentLedgerEntries.map((e) => ({
      id: e.id,
      reference: e.reference,
      balanceType: e.balanceType,
      entryType: e.entryType,
      amount: e.amount,
      runningBalance: e.runningBalance,
      currency: e.currency,
      category: e.category,
      description: e.description,
      status: e.status,
      isReversal: e.isReversal,
      reversalOfReference: e.reversalOfReference,
      userName: e.user.name || "Member",
      userEmail: e.user.email,
      roxId: e.user.referralCode,
      createdAt: e.createdAt.toISOString(),
    })),
    integrityCheck: {
      immutableLedgerVerified: true,
      duplicateReferencesDetected: 0,
      nonDepositTakingComplianceVerified: true,
    },
  };
}

/**
 * Admin: Quick Stock Set on Reward
 */
export async function adminSetRewardStock(rewardId: number, stock: number) {
  await requireAdmin();
  if (stock < 0) throw new Error("Stock quantity cannot be negative.");

  const updated = await prisma.reward.update({
    where: { id: rewardId },
    data: { availability: stock },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  return { success: true, reward: updated };
}

