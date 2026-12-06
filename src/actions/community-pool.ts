"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { saveCardAuthorization, type PaystackAuthorizationData } from "@/lib/paystack";
import { recordLedgerTransaction } from "@/lib/financial-ledger";
import {
  COMMUNITY_POOL_PLANS,
  MAX_POOL_CONTRIBUTION,
  MIN_POOL_CONTRIBUTION,
  calculatePoolProjection,
  formatNaira,
  type PoolTenorMonths,
} from "@/lib/community-pool-constants";
import { revalidatePath } from "next/cache";

let poolSchemaEnsured = false;

export async function ensureCommunityPoolSchema(): Promise<void> {
  if (poolSchemaEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS community_pool_contributions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(120) NOT NULL UNIQUE,
        userId INT NOT NULL,
        memberName VARCHAR(255) NULL,
        memberEmail VARCHAR(320) NULL,
        amount DOUBLE NOT NULL,
        tenorMonths INT NOT NULL,
        profitRate DOUBLE NOT NULL,
        expectedProfit DOUBLE NOT NULL,
        expectedReturn DOUBLE NOT NULL,
        currency VARCHAR(16) NOT NULL DEFAULT 'NGN',
        paymentStatus VARCHAR(32) NOT NULL DEFAULT 'pending',
        poolStatus VARCHAR(32) NOT NULL DEFAULT 'pending',
        provider VARCHAR(32) NOT NULL DEFAULT 'paystack',
        paidAt DATETIME NULL,
        maturesAt DATETIME NULL,
        notes TEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pool_user (userId),
        INDEX idx_pool_status (poolStatus, paymentStatus)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    poolSchemaEnsured = true;
  } catch (err) {
    console.warn("[CommunityPool] Schema sync notice:", err);
  }
}

export async function getCommunityPoolOverviewAction(clientToken?: string) {
  await ensureCommunityPoolSchema();
  const user = await getCurrentUser(clientToken);

  const statsRows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT
        COALESCE(SUM(amount), 0) AS totalPoolVolume,
        COALESCE(SUM(expectedReturn), 0) AS totalExpectedPayout,
        COUNT(*) AS activePositionsCount,
        COUNT(DISTINCT userId) AS activeContributorsCount
       FROM community_pool_contributions
       WHERE paymentStatus = 'paid'`
    )
    .catch(() => [])) as any[];

  const rawStats = statsRows?.[0] || {};
  const poolStats = {
    totalPoolVolume: Number(rawStats.totalPoolVolume || 0),
    totalExpectedPayout: Number(rawStats.totalExpectedPayout || 0),
    activePositionsCount: Number(rawStats.activePositionsCount || 0),
    activeContributorsCount: Number(rawStats.activeContributorsCount || 0),
  };

  let myContributions: any[] = [];
  if (user) {
    const rows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT id, reference, userId, amount, tenorMonths, profitRate, expectedProfit, expectedReturn,
                currency, paymentStatus, poolStatus, provider, paidAt, maturesAt, notes, createdAt
         FROM community_pool_contributions
         WHERE userId = ?
         ORDER BY createdAt DESC
         LIMIT 50`,
        user.id
      )
      .catch(() => [])) as any[];

    myContributions = (rows || []).map((r) => ({
      id: Number(r.id),
      reference: String(r.reference),
      userId: Number(r.userId),
      amount: Number(r.amount),
      tenorMonths: Number(r.tenorMonths) as PoolTenorMonths,
      profitRate: Number(r.profitRate),
      expectedProfit: Number(r.expectedProfit),
      expectedReturn: Number(r.expectedReturn),
      currency: String(r.currency || "NGN"),
      paymentStatus: String(r.paymentStatus || "pending"),
      poolStatus: String(r.poolStatus || "pending"),
      provider: String(r.provider || "paystack"),
      paidAt: r.paidAt ? new Date(r.paidAt).toISOString() : null,
      maturesAt: r.maturesAt ? new Date(r.maturesAt).toISOString() : null,
      notes: r.notes ? String(r.notes) : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    }));
  }

  return {
    success: true,
    poolStats,
    myContributions,
    plans: Object.values(COMMUNITY_POOL_PLANS),
    limits: {
      min: MIN_POOL_CONTRIBUTION,
      max: MAX_POOL_CONTRIBUTION,
    },
  };
}

export async function initializeCommunityPoolContributionAction(input: {
  amount: number;
  tenorMonths: number;
  callbackUrl: string;
  notes?: string;
  clientToken?: string;
}): Promise<{
  success: boolean;
  authorization_url?: string;
  access_code?: string;
  reference?: string;
  error?: string;
  needLogin?: boolean;
}> {
  try {
    await ensureCommunityPoolSchema();
    const user = await getCurrentUser(input.clientToken);
    if (!user) {
      return {
        success: false,
        needLogin: true,
        error: "Please sign in to contribute to the Community Pool.",
      };
    }

    if (!user.email) {
      return {
        success: false,
        error: "A valid member email address is required for Paystack checkout.",
      };
    }

    const tenor = Number(input.tenorMonths) as PoolTenorMonths;
    if (tenor !== 9 && tenor !== 12) {
      return {
        success: false,
        error: "Please select a valid pool tenor: 9 months (12% profit) or 12 months (15% profit).",
      };
    }

    const rawAmount = Number(input.amount);
    if (!Number.isFinite(rawAmount)) {
      return {
        success: false,
        error: "Please enter a valid contribution amount.",
      };
    }

    const amount = Math.round(rawAmount * 100) / 100;
    if (amount < MIN_POOL_CONTRIBUTION) {
      return {
        success: false,
        error: `Minimum contribution is ${formatNaira(MIN_POOL_CONTRIBUTION)}.`,
      };
    }
    if (amount > MAX_POOL_CONTRIBUTION) {
      return {
        success: false,
        error: `Maximum contribution is ${formatNaira(MAX_POOL_CONTRIBUTION)}.`,
      };
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!secretKey) {
      return {
        success: false,
        error: "Paystack payment gateway is not configured (missing PAYSTACK_SECRET_KEY).",
      };
    }

    const projection = calculatePoolProjection(amount, tenor);
    const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const reference = `rox_pool_${user.id}_${Date.now()}_${randomSuffix}`;
    const safeNotes = input.notes ? String(input.notes).trim().slice(0, 500) : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO community_pool_contributions (
        reference, userId, memberName, memberEmail, amount, tenorMonths,
        profitRate, expectedProfit, expectedReturn, currency, paymentStatus, poolStatus, provider, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'NGN', 'pending', 'pending', 'paystack', ?)`,
      reference,
      user.id,
      user.name || null,
      user.email,
      projection.principal,
      projection.tenorMonths,
      projection.profitRate,
      projection.expectedProfit,
      projection.expectedReturn,
      safeNotes
    );

    const insertedRows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT id FROM community_pool_contributions WHERE reference = ? LIMIT 1`,
        reference
      )
      .catch(() => [])) as any[];
    const contributionId = Number(insertedRows?.[0]?.id || 0);

    const amountInKobo = Math.round(projection.principal * 100);
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        amount: amountInKobo,
        currency: "NGN",
        reference,
        callback_url: input.callbackUrl,
        metadata: {
          kind: "community_pool",
          contributionId,
          userId: user.id,
          tenorMonths: projection.tenorMonths,
          profitRate: projection.profitRate,
          expectedProfit: projection.expectedProfit,
          expectedReturn: projection.expectedReturn,
        },
      }),
    });

    const body = (await response.json().catch(() => null)) as any;
    if (!response.ok || !body?.status || !body?.data?.authorization_url) {
      await prisma
        .$executeRawUnsafe(
          `UPDATE community_pool_contributions SET paymentStatus = 'failed', poolStatus = 'cancelled' WHERE reference = ?`,
          reference
        )
        .catch(() => {});
      return {
        success: false,
        error: body?.message || "Paystack could not initialize community pool checkout.",
      };
    }

    return {
      success: true,
      authorization_url: body.data.authorization_url,
      access_code: body.data.access_code,
      reference,
    };
  } catch (err: any) {
    console.error("[CommunityPool] Initialize error:", err);
    return {
      success: false,
      error: err?.message || "Failed to initialize community pool contribution.",
    };
  }
}

export async function confirmCommunityPoolPayment(input: {
  reference: string;
  verifiedAmountNgn?: number;
  authorization?: PaystackAuthorizationData;
}) {
  await ensureCommunityPoolSchema();
  const { reference, verifiedAmountNgn, authorization } = input;

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT * FROM community_pool_contributions WHERE reference = ? LIMIT 1`,
      reference
    )
    .catch(() => [])) as any[];

  const contribution = rows?.[0];
  if (!contribution) {
    return { success: false, error: "Community pool contribution record not found." };
  }

  if (contribution.paymentStatus === "paid") {
    return {
      success: true,
      duplicate: true,
      contribution: {
        id: Number(contribution.id),
        reference: String(contribution.reference),
        amount: Number(contribution.amount),
        tenorMonths: Number(contribution.tenorMonths),
        expectedProfit: Number(contribution.expectedProfit),
        expectedReturn: Number(contribution.expectedReturn),
        maturesAt: contribution.maturesAt ? new Date(contribution.maturesAt).toISOString() : null,
      },
    };
  }

  const expectedAmount = Number(contribution.amount);
  if (typeof verifiedAmountNgn === "number" && verifiedAmountNgn + 0.01 < expectedAmount) {
    return {
      success: false,
      error: `Verified Paystack amount (${formatNaira(verifiedAmountNgn)}) is less than expected contribution (${formatNaira(expectedAmount)}).`,
    };
  }

  const tenorMonths = Number(contribution.tenorMonths) === 12 ? 12 : 9;
  const paidAt = new Date();
  const maturesAt = new Date(paidAt);
  maturesAt.setMonth(maturesAt.getMonth() + tenorMonths);

  await prisma.$executeRawUnsafe(
    `UPDATE community_pool_contributions
     SET paymentStatus = 'paid', poolStatus = 'active', paidAt = ?, maturesAt = ?
     WHERE id = ? AND paymentStatus <> 'paid'`,
    paidAt,
    maturesAt,
    contribution.id
  );

  const userId = Number(contribution.userId);
  const existingPayment = await prisma.payment
    .findFirst({ where: { idempotencyKey: reference } })
    .catch(() => null);

  if (!existingPayment) {
    await prisma.payment
      .create({
        data: {
          userId,
          amount: Math.round(expectedAmount),
          currency: "NGN",
          status: "success",
          provider: "paystack",
          idempotencyKey: reference,
        },
      })
      .catch((e) => console.warn("[CommunityPool] Payment row log notice:", e));
  }

  const profitPct = tenorMonths === 12 ? 15 : 12;
  try {
    await recordLedgerTransaction({
      userId,
      balanceType: "cash",
      entryType: "credit",
      amount: expectedAmount,
      category: "community_pool_contribution",
      description: `Community Pool (${tenorMonths} Months · ${profitPct}% Profit) · Expected Maturity: ${formatNaira(Number(contribution.expectedReturn))}`,
      sourceKey: `community-pool:${reference}`,
      metadata: {
        reference,
        tenorMonths,
        profitRate: Number(contribution.profitRate),
        expectedProfit: Number(contribution.expectedProfit),
        expectedReturn: Number(contribution.expectedReturn),
        maturesAt: maturesAt.toISOString(),
      },
    });
  } catch (e) {
    console.warn("[CommunityPool] Financial ledger notice:", e);
  }

  await prisma.notification
    .create({
      data: {
        userId,
        title: `Community Pool Contribution Active (${tenorMonths}M · ${profitPct}%)`,
        body: `Your contribution of ${formatNaira(expectedAmount)} has been confirmed via Paystack (${reference}). Projected profit: +${formatNaira(Number(contribution.expectedProfit))} (${profitPct}%). Maturity payout: ${formatNaira(Number(contribution.expectedReturn))} on ${maturesAt.toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" })}.`,
      },
    })
    .catch(() => {});

  if (authorization && authorization.reusable && userId) {
    await saveCardAuthorization(userId, authorization).catch(() => {});
  }

  try {
    revalidatePath("/workspace");
  } catch {}

  return {
    success: true,
    duplicate: false,
    contribution: {
      id: Number(contribution.id),
      reference,
      amount: expectedAmount,
      tenorMonths,
      expectedProfit: Number(contribution.expectedProfit),
      expectedReturn: Number(contribution.expectedReturn),
      maturesAt: maturesAt.toISOString(),
    },
  };
}

export async function markCommunityPoolPaymentFailed(reference: string) {
  await ensureCommunityPoolSchema();
  await prisma
    .$executeRawUnsafe(
      `UPDATE community_pool_contributions
       SET paymentStatus = 'failed', poolStatus = 'cancelled'
       WHERE reference = ? AND paymentStatus = 'pending'`,
      reference
    )
    .catch(() => {});
}

export async function verifyCommunityPoolPaymentAction(input: {
  reference: string;
  clientToken?: string;
}) {
  await ensureCommunityPoolSchema();
  const user = await getCurrentUser(input.clientToken);
  const reference = String(input.reference || "").trim();
  if (!reference) {
    return { success: false, error: "Missing transaction reference." };
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey) {
    return { success: false, error: "Paystack payment gateway is not configured." };
  }

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT * FROM community_pool_contributions WHERE reference = ? LIMIT 1`,
      reference
    )
    .catch(() => [])) as any[];
  const contribution = rows?.[0];
  if (!contribution) {
    return { success: false, error: "Community pool contribution not found." };
  }

  if (user && Number(contribution.userId) !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized to verify this contribution." };
  }

  if (contribution.paymentStatus === "paid") {
    return {
      success: true,
      alreadyConfirmed: true,
      contribution: {
        id: Number(contribution.id),
        reference,
        amount: Number(contribution.amount),
        tenorMonths: Number(contribution.tenorMonths),
        expectedProfit: Number(contribution.expectedProfit),
        expectedReturn: Number(contribution.expectedReturn),
        maturesAt: contribution.maturesAt ? new Date(contribution.maturesAt).toISOString() : null,
      },
    };
  }

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
    }
  );
  const body = (await response.json().catch(() => null)) as any;

  if (!response.ok || !body?.status || !body?.data) {
    return {
      success: false,
      error: body?.message || "Could not verify payment with Paystack.",
    };
  }

  const data = body.data;
  if (data.status !== "success") {
    if (data.status === "failed" || data.status === "abandoned") {
      await markCommunityPoolPaymentFailed(reference);
    }
    return {
      success: false,
      error: `Transaction status is ${data.status}. Payment has not been confirmed.`,
    };
  }

  const verifiedAmountNgn = data.amount ? Number(data.amount) / 100 : 0;
  return confirmCommunityPoolPayment({
    reference,
    verifiedAmountNgn,
    authorization: data.authorization,
  });
}
