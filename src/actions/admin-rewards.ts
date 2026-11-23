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
