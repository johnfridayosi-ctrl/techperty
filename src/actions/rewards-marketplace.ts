"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireUser, requireAdmin } from "@/lib/session";
import { recordLedgerTransaction, createReversalTransaction } from "@/lib/financial-ledger";
import { revalidatePath } from "next/cache";
import {
  REWARD_CATEGORIES,
  REDEMPTION_STATUSES,
  type RewardCategoryType,
  type RedemptionStatusType,
} from "@shared/rewards-constants";

export { REWARD_CATEGORIES, REDEMPTION_STATUSES };
export type { RewardCategoryType, RedemptionStatusType };

const STARTER_REWARDS = [
  {
    name: "MTN / Airtel / Glo ₦2,000 Airtime Voucher",
    description: "Instant electronic airtime recharge code valid across all Nigerian telecom networks.",
    category: "airtime",
    imageUrl: "https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 80,
    cost: 80,
    cashComponent: 0,
    availability: 50,
    redemptionLimit: 3,
    termsAndConditions: "Electronic PIN delivered immediately upon approval. Valid for 90 days from issuance.",
    featured: true,
  },
  {
    name: "10GB High-Speed Developer Data Bundle",
    description: "Direct data top-up for remote development, coding sprints, and online course streaming.",
    category: "mobile_data",
    imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 140,
    cost: 140,
    cashComponent: 0,
    availability: 35,
    redemptionLimit: 2,
    termsAndConditions: "Applicable on MTN, Airtel, or Glo lines. Credited within 24 hours of approval.",
    featured: true,
  },
  {
    name: "Raspberry Pi 5 Developer & IoT Starter Kit",
    description: "Complete mini-computer kit including Raspberry Pi 5 board, case, power supply, and 64GB pre-loaded microSD.",
    category: "gadgets",
    imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 1200,
    cost: 1200,
    cashComponent: 15000,
    availability: 8,
    redemptionLimit: 1,
    termsAndConditions: "Physical delivery or office pick-up in Lagos/Abuja. Hardware warranty included.",
    featured: true,
  },
  {
    name: "30-Day Premium Gym & Wellness Pass",
    description: "Full access to verified partner fitness facilities, including pool and gym equipment in Lagos & Abuja.",
    category: "gym_subscriptions",
    imageUrl: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 350,
    cost: 350,
    cashComponent: 0,
    availability: 20,
    redemptionLimit: 1,
    termsAndConditions: "Must activate within 30 days of redemption. Non-transferable once activated.",
    featured: false,
  },
  {
    name: "Co-Working Café Gourmet Lunch Voucher",
    description: "₦10,000 meal and specialty coffee voucher valid at participating tech hub bistros.",
    category: "restaurant_vouchers",
    imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 200,
    cost: 200,
    cashComponent: 0,
    availability: 25,
    redemptionLimit: 2,
    termsAndConditions: "Redeemable in Lagos (VI, Lekki, Ikeja) and Abuja (Wuse 2, Maitama).",
    featured: false,
  },
  {
    name: "Tech Founders Retreat 2-Night Stay Discount",
    description: "Exclusive 30% discount benefit voucher for executive weekend retreat lodges.",
    category: "hotel_benefits",
    imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 450,
    cost: 450,
    cashComponent: 0,
    availability: 12,
    redemptionLimit: 1,
    termsAndConditions: "Advance booking required. Subject to partner resort availability.",
    featured: false,
  },
  {
    name: "₦20,000 Electronics & Book Voucher",
    description: "Redeemable against developer monitors, peripherals, and technical engineering books.",
    category: "shopping_vouchers",
    imageUrl: "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 500,
    cost: 500,
    cashComponent: 0,
    availability: 15,
    redemptionLimit: 2,
    termsAndConditions: "Digital voucher code valid online and in-store at partner outlets.",
    featured: true,
  },
  {
    name: "Full-Stack AI Agents Masterclass Enrollment",
    description: "Full lifetime access to live instructor-led cohort on building and deploying production AI agents.",
    category: "courses",
    imageUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 400,
    cost: 400,
    cashComponent: 0,
    availability: 30,
    redemptionLimit: 1,
    termsAndConditions: "Includes lab access, code repositories, and private cohort Discord channel.",
    featured: true,
  },
  {
    name: "Certified Systems Automation Professional Exam",
    description: "Official certification exam voucher with proctored verification badge and physical certificate.",
    category: "certifications",
    imageUrl: "https://images.unsplash.com/photo-1496171367470-9ed9a91ea931?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 650,
    cost: 650,
    cashComponent: 0,
    availability: 20,
    redemptionLimit: 1,
    termsAndConditions: "Valid for 6 months from redemption date. 1 retake included.",
    featured: false,
  },
  {
    name: "6-Month Cloud Server & Domain Hosting Bundle",
    description: "High-performance NVMe cloud VPS, free .com domain name, and automated SSL certificate package.",
    category: "software_subscriptions",
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 550,
    cost: 550,
    cashComponent: 0,
    availability: 25,
    redemptionLimit: 1,
    termsAndConditions: "Redeemable with our cloud infrastructure partners. Renewal rates apply after 6 months.",
    featured: true,
  },
  {
    name: "Lagos Tech Founders Summit 2026 VIP Ticket",
    description: "VIP access badge to annual conference, investor dinner, and private networking lounge.",
    category: "event_tickets",
    imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 750,
    cost: 750,
    cashComponent: 0,
    availability: 15,
    redemptionLimit: 1,
    termsAndConditions: "Digital badge assigned to verified member name. Non-transferable.",
    featured: true,
  },
  {
    name: "CAC Business Registration & Legal Advisory Pack",
    description: "Complete incorporation support for Nigerian tech startups including constitution and tax ID processing.",
    category: "business_services",
    imageUrl: "https://images.unsplash.com/photo-1450133064473-71024230f91b?w=500&auto=format&fit=crop&q=80",
    pointsRequired: 900,
    cost: 900,
    cashComponent: 10000,
    availability: 10,
    redemptionLimit: 1,
    termsAndConditions: "Includes statutory CAC filing fees and legal partner consultation.",
    featured: true,
  },
];

/**
 * Seed starter rewards if none exist
 */
export async function seedStarterRewards() {
  const count = await prisma.reward.count();
  if (count > 0) return;

  for (const item of STARTER_REWARDS) {
    await prisma.reward.create({
      data: {
        ...item,
        status: "available",
        eligibility: "All active members",
        isStarter: true,
      },
    });
  }
}

/**
 * Fetch marketplace catalogue and user's redemption history
 */
export async function getRewardsMarketplace(category?: string) {
  const user = await getCurrentUser();
  await seedStarterRewards();

  const whereClause: any = { status: "available" };
  if (category && category !== "all") {
    whereClause.category = category;
  }

  const [rewards, userRedemptions, pointsAccount, wallet] = await Promise.all([
    prisma.reward.findMany({
      where: whereClause,
      orderBy: [{ featured: "desc" }, { pointsRequired: "asc" }],
    }),
    user
      ? prisma.rewardRedemption.findMany({
          where: { userId: user.id },
          include: { reward: true },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    user
      ? prisma.pointsAccount.findUnique({ where: { userId: user.id } })
      : Promise.resolve(null),
    user
      ? prisma.wallet.findUnique({ where: { userId: user.id } })
      : Promise.resolve(null),
  ]);

  return {
    categories: REWARD_CATEGORIES,
    rewards: rewards.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      category: r.category,
      imageUrl: r.imageUrl,
      pointsRequired: r.pointsRequired,
      cashComponent: r.cashComponent,
      availability: r.availability,
      redemptionLimit: r.redemptionLimit,
      termsAndConditions: r.termsAndConditions,
      featured: r.featured,
      isOutOfStock: r.availability <= 0,
    })),
    userBalances: {
      loyaltyPoints: pointsAccount?.balance || 0,
      cashBalance: wallet?.cashBalance || 0,
      commissionBalance: wallet?.commissionBalance || 0,
      rewardCreditBalance: wallet?.rewardCreditBalance || 0,
    },
    userRedemptions: userRedemptions.map((ur) => ({
      id: ur.id,
      reference: ur.reference,
      rewardId: ur.rewardId,
      rewardName: ur.reward.name,
      rewardCategory: ur.reward.category,
      rewardImageUrl: ur.reward.imageUrl,
      pointsDeducted: ur.pointsDeducted,
      cashPaid: ur.cashPaid,
      status: ur.status as RedemptionStatusType,
      voucherCode: ur.voucherCode,
      collectionLocation: ur.collectionLocation,
      deliveryDetails: ur.deliveryDetails,
      adminNotes: ur.adminNotes,
      createdAt: ur.createdAt.toISOString(),
      approvedAt: ur.approvedAt?.toISOString() || null,
      fulfilledAt: ur.fulfilledAt?.toISOString() || null,
      refundedAt: ur.refundedAt?.toISOString() || null,
    })),
  };
}

/**
 * Execute Reward Redemption Pipeline:
 * Select reward → Validate eligibility → Confirm redemption → Reserve/deduct points → Generate reference → Fulfil reward → Update status
 */
export async function redeemRewardAction(input: {
  rewardId: number;
  deliveryDetails?: string;
  collectionLocation?: string;
}) {
  const user = await requireUser();
  const { rewardId, deliveryDetails, collectionLocation } = input;

  const reward = await prisma.reward.findUnique({
    where: { id: rewardId },
  });

  if (!reward || reward.status !== "available") {
    throw new Error("Reward is currently unavailable or inactive.");
  }

  if (reward.availability <= 0) {
    throw new Error("This reward is currently out of stock. Please check back later.");
  }

  // Check user redemption limit
  const previousRedemptionsCount = await prisma.rewardRedemption.count({
    where: {
      userId: user.id,
      rewardId,
      status: { notIn: ["rejected", "refunded"] },
    },
  });

  if (previousRedemptionsCount >= reward.redemptionLimit) {
    throw new Error(`You have reached the maximum redemption limit (${reward.redemptionLimit}) for this reward.`);
  }

  // Check user points balance
  const pointsAccount = await prisma.pointsAccount.findUnique({
    where: { userId: user.id },
  });

  const availablePoints = pointsAccount?.balance || 0;
  if (availablePoints < reward.pointsRequired) {
    throw new Error(
      `Insufficient loyalty points. Required: ${reward.pointsRequired} PTS, Available: ${availablePoints} PTS.`
    );
  }

  // Check cash component if applicable
  if (reward.cashComponent > 0) {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: user.id },
    });
    const availableCash = wallet?.cashBalance || 0;
    if (availableCash < reward.cashComponent) {
      throw new Error(
        `Insufficient cash balance for co-pay. Required: ₦${reward.cashComponent.toLocaleString()}, Available: ₦${availableCash.toLocaleString()}. Please fund your cash balance or request assistance.`
      );
    }
  }

  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const reference = `RWD-RED-${user.id}-${dateStr}-${rand}`;
  const voucherCode = `ROX-${reward.category.slice(0, 3).toUpperCase()}-${rand}${Date.now().toString().slice(-4)}`;

  // Atomic Redemption Execution
  const redemption = await prisma.$transaction(async (tx) => {
    // 1. Decrement availability, increment totalClaimed
    await tx.reward.update({
      where: { id: rewardId },
      data: {
        availability: { decrement: 1 },
        totalClaimed: { increment: 1 },
      },
    });

    // 2. Deduct points via immutable financial ledger
    await recordLedgerTransaction({
      userId: user.id,
      balanceType: "loyalty_points",
      entryType: "debit",
      amount: reward.pointsRequired,
      category: "reward_redemption",
      description: `Redeemed Reward: ${reward.name} (Ref: ${reference})`,
      sourceKey: `reward-redemption:${user.id}:${rewardId}:${reference}`,
      metadata: {
        rewardId,
        rewardName: reward.name,
        category: reward.category,
        voucherCode,
      },
    });

    // 3. Deduct cash co-pay if applicable
    if (reward.cashComponent > 0) {
      await recordLedgerTransaction({
        userId: user.id,
        balanceType: "cash",
        entryType: "debit",
        amount: reward.cashComponent,
        category: "reward_copay",
        description: `Reward Cash Co-Pay: ${reward.name} (Ref: ${reference})`,
        sourceKey: `reward-copay:${user.id}:${rewardId}:${reference}`,
        metadata: { rewardId, reference },
      });
    }

    // 4. Create RewardRedemption record with status "pending"
    const newRedemption = await tx.rewardRedemption.create({
      data: {
        reference,
        rewardId,
        userId: user.id,
        pointsDeducted: reward.pointsRequired,
        cashPaid: reward.cashComponent,
        status: "pending",
        voucherCode,
        deliveryDetails,
        collectionLocation,
      },
    });

    // 5. Member Notification
    await tx.notification.create({
      data: {
        userId: user.id,
        title: `🎁 Reward Redemption Confirmed: ${reward.name}`,
        body: `Your redemption request (Ref: ${reference}) has been placed into processing. Your voucher code is: ${voucherCode}.`,
      },
    });

    // 6. Audit Log
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "REWARD_REDEEMED",
        entityType: "reward_redemption",
        entityId: reference,
        metadata: JSON.stringify({
          rewardId,
          rewardName: reward.name,
          pointsDeducted: reward.pointsRequired,
          voucherCode,
        }),
      },
    });

    return newRedemption;
  });

  revalidatePath("/workspace");
  return {
    success: true,
    redemption,
    reference,
    voucherCode,
    message: `Redemption placed successfully! Reference: ${reference}`,
  };
}

/**
 * Admin: Create New Reward in Catalogue
 */
export async function adminCreateRewardAction(input: {
  name: string;
  description: string;
  category: string;
  imageUrl?: string;
  pointsRequired: number;
  cashComponent?: number;
  availability: number;
  redemptionLimit?: number;
  termsAndConditions?: string;
  featured?: boolean;
}) {
  await requireAdmin();

  const reward = await prisma.reward.create({
    data: {
      name: input.name,
      description: input.description,
      category: input.category,
      imageUrl: input.imageUrl,
      pointsRequired: input.pointsRequired,
      cost: input.pointsRequired,
      cashComponent: input.cashComponent || 0,
      availability: input.availability,
      redemptionLimit: input.redemptionLimit || 1,
      termsAndConditions: input.termsAndConditions,
      featured: Boolean(input.featured),
      status: "available",
      isStarter: false,
    },
  });

  revalidatePath("/workspace");
  return { success: true, reward };
}

/**
 * Admin: Update Existing Reward
 */
export async function adminUpdateRewardAction(
  id: number,
  input: {
    name?: string;
    description?: string;
    category?: string;
    imageUrl?: string;
    pointsRequired?: number;
    cashComponent?: number;
    availability?: number;
    redemptionLimit?: number;
    termsAndConditions?: string;
    status?: string;
    featured?: boolean;
  }
) {
  await requireAdmin();

  const updated = await prisma.reward.update({
    where: { id },
    data: {
      ...input,
      cost: input.pointsRequired !== undefined ? input.pointsRequired : undefined,
    },
  });

  revalidatePath("/workspace");
  return { success: true, reward: updated };
}

/**
 * Admin: Update Redemption Status Pipeline
 * Pending → Approved → Processing → Ready for Collection → Completed / Rejected
 */
export async function adminUpdateRedemptionStatusAction(params: {
  redemptionId: number;
  status: RedemptionStatusType;
  adminNotes?: string;
  collectionLocation?: string;
  voucherCode?: string;
}) {
  const admin = await requireAdmin();
  const { redemptionId, status, adminNotes, collectionLocation, voucherCode } = params;

  const redemption = await prisma.rewardRedemption.findUnique({
    where: { id: redemptionId },
    include: { reward: true, user: true },
  });

  if (!redemption) {
    throw new Error("Redemption record not found");
  }

  const updates: any = {
    status,
    adminNotes: adminNotes || redemption.adminNotes,
    collectionLocation: collectionLocation || redemption.collectionLocation,
    voucherCode: voucherCode || redemption.voucherCode,
  };

  if (status === "approved" && !redemption.approvedAt) {
    updates.approvedAt = new Date();
  }
  if (status === "completed" && !redemption.fulfilledAt) {
    updates.fulfilledAt = new Date();
  }

  const result = await prisma.rewardRedemption.update({
    where: { id: redemptionId },
    data: updates,
  });

  // Notify member
  await prisma.notification.create({
    data: {
      userId: redemption.userId,
      title: `Redemption Status: ${status.replace(/_/g, " ").toUpperCase()}`,
      body: `Your reward "${redemption.reward.name}" (Ref: ${redemption.reference}) status has been updated to "${status.replace(/_/g, " ")}". ${adminNotes ? `Note: ${adminNotes}` : ""}`,
    },
  });

  revalidatePath("/workspace");
  return { success: true, redemption: result };
}

/**
 * Admin: Process Full Refund on Rejected / Cancelled Redemption
 * Restores points and cash to the member via an authorized reversal entry in FinancialLedger
 */
export async function adminRefundRedemptionAction(params: {
  redemptionId: number;
  reason: string;
}) {
  const admin = await requireAdmin();
  const { redemptionId, reason } = params;

  const redemption = await prisma.rewardRedemption.findUnique({
    where: { id: redemptionId },
    include: { reward: true, user: true },
  });

  if (!redemption) {
    throw new Error("Redemption record not found");
  }

  if (redemption.status === "refunded") {
    throw new Error("This redemption has already been refunded.");
  }

  await prisma.$transaction(async (tx) => {
    // 1. Refund points to user
    await recordLedgerTransaction({
      userId: redemption.userId,
      balanceType: "loyalty_points",
      entryType: "credit",
      amount: redemption.pointsDeducted,
      category: "reward_refund",
      description: `Authorised Refund: ${redemption.reward.name} (Ref: ${redemption.reference}) - ${reason}`,
      sourceKey: `refund-pts:${redemption.reference}:${Date.now()}`,
      isReversal: true,
      reversalOfReference: redemption.reference,
    });

    // 2. Refund cash co-pay if applicable
    if (redemption.cashPaid > 0) {
      await recordLedgerTransaction({
        userId: redemption.userId,
        balanceType: "cash",
        entryType: "credit",
        amount: redemption.cashPaid,
        category: "reward_cash_refund",
        description: `Authorised Cash Refund: ${redemption.reward.name} (Ref: ${redemption.reference})`,
        sourceKey: `refund-cash:${redemption.reference}:${Date.now()}`,
        isReversal: true,
        reversalOfReference: redemption.reference,
      });
    }

    // 3. Restore stock availability
    await tx.reward.update({
      where: { id: redemption.rewardId },
      data: {
        availability: { increment: 1 },
        totalClaimed: { decrement: 1 },
      },
    });

    // 4. Mark redemption as refunded
    await tx.rewardRedemption.update({
      where: { id: redemptionId },
      data: {
        status: "refunded",
        refundedAt: new Date(),
        adminNotes: reason,
      },
    });

    // 5. Notify member
    await tx.notification.create({
      data: {
        userId: redemption.userId,
        title: `🔄 Reward Refunded: ${redemption.reward.name}`,
        body: `Your redemption (${redemption.reference}) has been refunded. ${redemption.pointsDeducted} PTS ${redemption.cashPaid > 0 ? `and ₦${redemption.cashPaid.toLocaleString()}` : ""} have been credited back to your balance. Reason: ${reason}`,
      },
    });

    // 6. Audit Log
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "REWARD_REDEMPTION_REFUNDED",
        entityType: "reward_redemption",
        entityId: redemption.reference,
        metadata: JSON.stringify({
          redemptionId,
          refundedPoints: redemption.pointsDeducted,
          refundedCash: redemption.cashPaid,
          reason,
        }),
      },
    });
  });

  revalidatePath("/workspace");
  return { success: true, message: `Redemption ${redemption.reference} successfully refunded.` };
}
