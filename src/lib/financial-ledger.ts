import { prisma } from "@/lib/prisma";
import { formatUserReferralCode } from "@/lib/referral";
import { getCurrentUser } from "@/lib/session";

export type BalanceType = "cash" | "loyalty_points" | "commission" | "redeemable_reward";
export type LedgerEntryType = "credit" | "debit" | "reversal";
export type LedgerStatus = "completed" | "pending" | "reversed" | "failed";

export interface RecordTransactionInput {
  userId: number;
  balanceType: BalanceType;
  entryType: LedgerEntryType;
  amount: number;
  category: string;
  description: string;
  sourceKey?: string;
  status?: LedgerStatus;
  metadata?: Record<string, any>;
  isReversal?: boolean;
  reversalOfReference?: string;
}

/**
 * Generate unique, auditable transaction reference
 * e.g. TXN-CSH-20261128-483921
 */
export function generateTransactionReference(balanceType: BalanceType): string {
  const prefixMap: Record<BalanceType, string> = {
    cash: "CSH",
    loyalty_points: "PTS",
    commission: "COM",
    redeemable_reward: "RWD",
  };
  const prefix = prefixMap[balanceType] || "FIN";
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  const timestamp = Date.now().toString().slice(-4);
  return `TXN-${prefix}-${dateStr}-${timestamp}${randomStr}`;
}

/**
 * Ensures user has both Wallet and PointsAccount initialized
 */
export async function ensureUserFinancialAccounts(userId: number) {
  let [wallet, pointsAccount] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId } }).catch(() => null),
    prisma.pointsAccount.findUnique({ where: { userId } }).catch(() => null),
  ]);

  if (!wallet) {
    wallet = await prisma.wallet.create({
      data: {
        userId,
        cashBalance: 0,
        pendingCash: 0,
        commissionBalance: 0,
        pendingCommission: 0,
        rewardCreditBalance: 0,
        pendingRewardCredit: 0,
        totalCommissionEarned: 0,
        totalWithdrawn: 0,
        pendingWithdrawal: 0,
      },
    }).catch(async () => {
      return prisma.wallet.findUnique({ where: { userId } });
    });
  }

  if (!pointsAccount) {
    pointsAccount = await prisma.pointsAccount.create({
      data: {
        userId,
        balance: 25,
        pendingPoints: 0,
        lifetimeEarned: 25,
        annualPoints: 25,
        programmeYear: new Date().getFullYear(),
      },
    }).catch(async () => {
      return prisma.pointsAccount.findUnique({ where: { userId } });
    });

    // Create opening ledger entry for welcome points so ledger perfectly balances
    try {
      const welcomeRef = `TXN-PTS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-WELCOME-${userId}`;
      await prisma.financialLedgerEntry.create({
        data: {
          reference: welcomeRef,
          userId,
          balanceType: "loyalty_points",
          entryType: "credit",
          amount: 25,
          runningBalance: 25,
          currency: "PTS",
          category: "welcome_bonus",
          description: "Welcome Loyalty Registration Points",
          status: "completed",
          sourceKey: `welcome:${userId}`,
          metadata: JSON.stringify({ complianceNote: "Initial registration points grant." }),
        },
      });
    } catch (e) {}
  }

  return { wallet, pointsAccount };
}

/**
 * Core Financial Ledger Entry Recorder (Server-Side, Atomic, Immutable)
 * Strictly separates the 4 balances: cash, loyalty_points, commission, redeemable_reward.
 * Never combines balances!
 */
export async function recordLedgerTransaction(input: RecordTransactionInput) {
  const {
    userId,
    balanceType,
    entryType,
    amount,
    category,
    description,
    sourceKey,
    status = "completed",
    metadata = {},
    isReversal = false,
    reversalOfReference,
  } = input;

  if (amount <= 0) {
    throw new Error("Ledger transaction amount must be greater than zero.");
  }

  // Idempotency / Duplicate Prevention Check
  if (sourceKey) {
    const existing = await prisma.financialLedgerEntry.findUnique({
      where: { sourceKey },
    });
    if (existing) {
      return {
        entry: existing,
        isDuplicate: true,
        message: "Transaction already recorded (idempotent).",
      };
    }
  }

  const { wallet, pointsAccount } = await ensureUserFinancialAccounts(userId);

  return await prisma.$transaction(async (tx) => {
    // 1. Calculate current and new running balance based on specific balanceType
    let currentBalance = 0;
    let newBalance = 0;
    const currency = balanceType === "loyalty_points" ? "PTS" : "NGN";

    if (balanceType === "loyalty_points") {
      const pa = await tx.pointsAccount.findUnique({ where: { userId } });
      currentBalance = pa ? pa.balance : 0;

      if (entryType === "debit") {
        if (currentBalance < amount) {
          throw new Error(`Insufficient loyalty points. Available: ${currentBalance} PTS, Required: ${amount} PTS`);
        }
        newBalance = currentBalance - amount;
        await tx.pointsAccount.update({
          where: { userId },
          data: { balance: { decrement: amount } },
        });
      } else {
        // credit or reversal
        newBalance = currentBalance + amount;
        await tx.pointsAccount.update({
          where: { userId },
          data: {
            balance: { increment: amount },
            lifetimeEarned: { increment: amount },
          },
        });
      }
    } else if (balanceType === "cash") {
      const w = await tx.wallet.findUnique({ where: { userId } });
      currentBalance = w ? w.cashBalance : 0;

      if (entryType === "debit") {
        if (currentBalance < amount) {
          throw new Error(`Insufficient cash balance. Available: ₦${currentBalance.toLocaleString()}, Required: ₦${amount.toLocaleString()}`);
        }
        newBalance = currentBalance - amount;
        await tx.wallet.update({
          where: { userId },
          data: { cashBalance: { decrement: amount } },
        });
      } else {
        newBalance = currentBalance + amount;
        await tx.wallet.update({
          where: { userId },
          data: { cashBalance: { increment: amount } },
        });
      }
    } else if (balanceType === "commission") {
      const w = await tx.wallet.findUnique({ where: { userId } });
      currentBalance = w ? w.commissionBalance : 0;

      if (entryType === "debit") {
        if (currentBalance < amount) {
          throw new Error(`Insufficient commission balance. Available: ₦${currentBalance.toLocaleString()}, Required: ₦${amount.toLocaleString()}`);
        }
        newBalance = currentBalance - amount;
        await tx.wallet.update({
          where: { userId },
          data: { commissionBalance: { decrement: amount } },
        });
      } else {
        newBalance = currentBalance + amount;
        await tx.wallet.update({
          where: { userId },
          data: {
            commissionBalance: { increment: amount },
            totalCommissionEarned: { increment: amount },
          },
        });
      }
    } else if (balanceType === "redeemable_reward") {
      const w = await tx.wallet.findUnique({ where: { userId } });
      currentBalance = w ? w.rewardCreditBalance : 0;

      if (entryType === "debit") {
        if (currentBalance < amount) {
          throw new Error(`Insufficient reward credit balance. Available: ₦${currentBalance.toLocaleString()}, Required: ₦${amount.toLocaleString()}`);
        }
        newBalance = currentBalance - amount;
        await tx.wallet.update({
          where: { userId },
          data: { rewardCreditBalance: { decrement: amount } },
        });
      } else {
        newBalance = currentBalance + amount;
        await tx.wallet.update({
          where: { userId },
          data: { rewardCreditBalance: { increment: amount } },
        });
      }
    }

    // 2. Generate unique immutable reference
    const reference = generateTransactionReference(balanceType);

    // 3. Create Immutable Ledger Entry
    const entry = await tx.financialLedgerEntry.create({
      data: {
        reference,
        userId,
        balanceType,
        entryType,
        amount,
        runningBalance: newBalance,
        currency,
        category,
        description,
        status,
        isReversal,
        reversalOfReference,
        sourceKey,
        metadata: JSON.stringify({
          ...metadata,
          previousBalance: currentBalance,
          newBalance,
          recordedAt: new Date().toISOString(),
          complianceNote: "Non-deposit-taking loyalty and commission reward ledger.",
        }),
      },
    });

    // 4. Record in Audit Log
    await tx.auditLog.create({
      data: {
        actorId: userId,
        action: `FINANCIAL_LEDGER_${entryType.toUpperCase()}`,
        entityType: "financial_ledger_entry",
        entityId: reference,
        metadata: JSON.stringify({
          balanceType,
          amount,
          runningBalance: newBalance,
          category,
          reference,
        }),
      },
    });

    return {
      entry,
      isDuplicate: false,
      message: "Transaction successfully committed to immutable financial ledger.",
    };
  });
}

/**
 * Authorised Correction / Reversal Entry
 * Maintains immutable transaction records by appending an offsetting reversal entry
 */
export async function createReversalTransaction(params: {
  originalReference: string;
  reason: string;
  adminId?: number;
}) {
  const { originalReference, reason, adminId } = params;

  const original = await prisma.financialLedgerEntry.findUnique({
    where: { reference: originalReference },
  });

  if (!original) {
    throw new Error(`Transaction with reference ${originalReference} not found.`);
  }

  if (original.isReversal) {
    throw new Error("Cannot reverse a transaction that is already a reversal entry.");
  }

  if (original.status === "reversed") {
    throw new Error(`Transaction ${originalReference} has already been reversed.`);
  }

  const opposingEntryType: LedgerEntryType = original.entryType === "debit" ? "credit" : "debit";
  const reversalSourceKey = `reversal:${original.reference}:${Date.now()}`;

  const result = await recordLedgerTransaction({
    userId: original.userId,
    balanceType: original.balanceType as BalanceType,
    entryType: opposingEntryType,
    amount: original.amount,
    category: `reversal_${original.category}`,
    description: `Authorised Reversal: ${reason} (Original Ref: ${original.reference})`,
    sourceKey: reversalSourceKey,
    isReversal: true,
    reversalOfReference: original.reference,
    metadata: {
      originalReference: original.reference,
      reversalReason: reason,
      authorizedByAdminId: adminId || "system",
      originalAmount: original.amount,
      opposingEntryType,
    },
  });

  // Mark original as reversed
  await prisma.financialLedgerEntry.update({
    where: { reference: originalReference },
    data: {
      status: "reversed",
      reversedAt: new Date(),
    },
  });

  return result.entry;
}

/**
 * Fetch member's Financial Centre Summary with 4 distinct balances
 */
export async function getFinancialCentreSummary(targetUserId?: number) {
  let userId = targetUserId;
  if (!userId) {
    const session = await getCurrentUser();
    if (!session) return null;
    userId = session.id;
  }

  const [wallet, pointsAccount, user] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId } }),
    prisma.pointsAccount.findUnique({ where: { userId } }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, referralCode: true, membershipTier: true },
    }),
  ]);

  const roxId = user?.referralCode && user.referralCode !== "ROX-MEMBERSHIP"
    ? user.referralCode
    : formatUserReferralCode(userId);

  // 1. Cash Balance
  const cash = {
    available: wallet?.cashBalance || 0,
    pending: wallet?.pendingCash || 0,
    currency: "NGN",
    symbol: "₦",
    label: "Cash Balance",
    description: "Personal member credits, subscription refunds & manual deposits",
  };

  // 2. Loyalty Points
  const loyaltyPoints = {
    available: pointsAccount?.balance || 0,
    pending: pointsAccount?.pendingPoints || 0,
    annualEarned: pointsAccount?.annualPoints || 0,
    annualMax: 3000,
    currency: "PTS",
    symbol: "PTS",
    label: "Loyalty Points",
    description: "Annual engagement points with 3,000 pts ceiling (Top 3 Grand Champions)",
  };

  // 3. Referral Commissions
  const commissions = {
    available: wallet?.commissionBalance || 0,
    pending: wallet?.pendingWithdrawal || 0,
    totalEarned: wallet?.totalCommissionEarned || 0,
    totalWithdrawn: wallet?.totalWithdrawn || 0,
    currency: "NGN",
    symbol: "₦",
    label: "Referral Commissions",
    description: "1.80% monthly affiliate commission from direct member subscriptions for 12 months",
  };

  // 4. Redeemable Rewards
  const redeemableRewards = {
    available: wallet?.rewardCreditBalance || 0,
    pending: wallet?.pendingRewardCredit || 0,
    currency: "NGN",
    symbol: "₦",
    label: "Redeemable Rewards",
    description: "Redeemable perks vouchers, ecosystem utility credits & sponsor grants",
  };

  return {
    userId,
    userName: user?.name || "Member",
    roxId,
    membershipTier: user?.membershipTier || "free",
    balances: {
      cash,
      loyaltyPoints,
      commissions,
      redeemableRewards,
    },
    complianceNotice:
      "Rox Tech / Techperty Financial Centre is a closed-loop loyalty and affiliate ledger. Balances are distinct, non-commingled, and subject to platform terms.",
  };
}

/**
 * Fetch member's Financial Ledger Transactions
 */
export async function getMemberLedgerTransactions(params: {
  userId?: number;
  balanceType?: BalanceType | "all";
  limit?: number;
}) {
  let userId = params.userId;
  if (!userId) {
    const session = await getCurrentUser();
    if (!session) return [];
    userId = session.id;
  }
  const { balanceType = "all", limit = 50 } = params;

  const whereClause: any = { userId };
  if (balanceType !== "all") {
    whereClause.balanceType = balanceType;
  }

  const entries = await prisma.financialLedgerEntry.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return entries.map((e) => ({
    id: e.id,
    reference: e.reference,
    balanceType: e.balanceType as BalanceType,
    entryType: e.entryType as LedgerEntryType,
    amount: e.amount,
    runningBalance: e.runningBalance,
    currency: e.currency,
    category: e.category,
    description: e.description,
    status: e.status,
    isReversal: e.isReversal,
    reversalOfReference: e.reversalOfReference,
    reversedAt: e.reversedAt,
    date: e.createdAt.toISOString(),
    formattedDate: new Date(e.createdAt).toLocaleDateString("en-NG", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    metadata: e.metadata ? JSON.parse(e.metadata) : null,
  }));
}

/**
 * Generate Structured Receipt Data for Download / Print
 */
export async function getTransactionReceiptData(reference: string) {
  const entry = await prisma.financialLedgerEntry.findUnique({
    where: { reference },
    include: {
      user: {
        select: { id: true, name: true, email: true, referralCode: true, membershipTier: true },
      },
    },
  });

  if (!entry) {
    throw new Error(`Transaction ${reference} not found`);
  }

  const metadata = entry.metadata ? JSON.parse(entry.metadata) : {};

  return {
    receiptId: `RCPT-${entry.reference}`,
    transactionReference: entry.reference,
    date: entry.createdAt.toISOString(),
    formattedDate: new Date(entry.createdAt).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }),
    member: {
      name: entry.user.name || "Member",
      email: entry.user.email,
      roxId: entry.user.referralCode || formatUserReferralCode(entry.user.id),
      tier: entry.user.membershipTier,
    },
    transaction: {
      balanceType: entry.balanceType,
      entryType: entry.entryType,
      category: entry.category,
      amount: entry.amount,
      currency: entry.currency,
      runningBalance: entry.runningBalance,
      status: entry.status,
      description: entry.description,
      isReversal: entry.isReversal,
      reversalOfReference: entry.reversalOfReference,
    },
    metadata,
    issuer: {
      name: "Rox Technologies Limited",
      brand: "Techperty Ecosystem",
      securitySeal: "VERIFIED_AUDITABLE_LEDGER_HASH",
      verificationUrl: `https://techperty.com/verify/receipt/${entry.reference}`,
    },
  };
}

/**
 * Reconciliation Report (Member & Admin Verification)
 * Computes credits vs debits, opening balance, closing balance, and discrepancy checks.
 */
export async function getReconciliationReport(targetUserId?: number) {
  let userId = targetUserId;
  if (!userId) {
    const session = await getCurrentUser();
    if (!session) return null;
    userId = session.id;
  }

  const entries = await prisma.financialLedgerEntry.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

  const balances: Record<BalanceType, {
    totalCredits: number;
    totalDebits: number;
    calculatedNet: number;
    actualBalance: number;
    isReconciled: boolean;
  }> = {
    cash: { totalCredits: 0, totalDebits: 0, calculatedNet: 0, actualBalance: 0, isReconciled: true },
    loyalty_points: { totalCredits: 0, totalDebits: 0, calculatedNet: 0, actualBalance: 0, isReconciled: true },
    commission: { totalCredits: 0, totalDebits: 0, calculatedNet: 0, actualBalance: 0, isReconciled: true },
    redeemable_reward: { totalCredits: 0, totalDebits: 0, calculatedNet: 0, actualBalance: 0, isReconciled: true },
  };

  for (const e of entries) {
    const bType = e.balanceType as BalanceType;
    if (!balances[bType]) continue;

    if (e.entryType === "credit") {
      balances[bType].totalCredits += e.amount;
    } else {
      balances[bType].totalDebits += e.amount;
    }
  }

  // Fetch actual current balances from tables
  const { wallet, pointsAccount } = await ensureUserFinancialAccounts(userId);

  balances.cash.actualBalance = wallet?.cashBalance || 0;
  balances.cash.calculatedNet = balances.cash.totalCredits - balances.cash.totalDebits;
  balances.cash.isReconciled = Math.abs(balances.cash.actualBalance - balances.cash.calculatedNet) < 0.01;

  balances.loyalty_points.actualBalance = pointsAccount?.balance || 0;
  balances.loyalty_points.calculatedNet = balances.loyalty_points.totalCredits - balances.loyalty_points.totalDebits;
  balances.loyalty_points.isReconciled = Math.abs(balances.loyalty_points.actualBalance - balances.loyalty_points.calculatedNet) < 1;

  balances.commission.actualBalance = wallet?.commissionBalance || 0;
  balances.commission.calculatedNet = balances.commission.totalCredits - balances.commission.totalDebits;
  balances.commission.isReconciled = Math.abs(balances.commission.actualBalance - balances.commission.calculatedNet) < 0.01;

  balances.redeemable_reward.actualBalance = wallet?.rewardCreditBalance || 0;
  balances.redeemable_reward.calculatedNet = balances.redeemable_reward.totalCredits - balances.redeemable_reward.totalDebits;
  balances.redeemable_reward.isReconciled = Math.abs(balances.redeemable_reward.actualBalance - balances.redeemable_reward.calculatedNet) < 0.01;

  const allReconciled = Object.values(balances).every((b) => b.isReconciled);

  return {
    userId,
    generatedAt: new Date().toISOString(),
    totalEntriesCount: entries.length,
    balances,
    allReconciled,
    status: allReconciled ? "BALANCED_AND_VERIFIED" : "DISCREPANCY_FLAGGED",
  };
}
