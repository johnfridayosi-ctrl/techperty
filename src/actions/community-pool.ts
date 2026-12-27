"use server";

import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { saveCardAuthorization, type PaystackAuthorizationData } from "@/lib/paystack";
import { recordLedgerTransaction } from "@/lib/financial-ledger";
import {
  COMMUNITY_POOL_PLANS,
  MAX_POOL_CONTRIBUTION,
  MIN_POOL_CONTRIBUTION,
  NIGERIAN_BANKS,
  calculatePoolProjection,
  formatNaira,
  type PoolTenorMonths,
} from "@/lib/community-pool-constants";
import { canAccessModule } from "@/lib/admin-constants";
import { revalidatePath } from "next/cache";

const POOL_SETTINGS_FILE = path.join(process.cwd(), "data", "community-pool-settings.json");

interface PoolStatusSettings {
  isOpen: boolean;
  isFrozen: boolean;
  updatedByEmail: string | null;
  updatedByName: string | null;
  updatedAt: string | null;
}

async function readPoolStatusFallback(): Promise<PoolStatusSettings> {
  try {
    const raw = await fs.readFile(POOL_SETTINGS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    const isOpen = parsed?.isOpen === true;
    return {
      isOpen,
      isFrozen: !isOpen,
      updatedByEmail: typeof parsed?.updatedByEmail === "string" ? parsed.updatedByEmail : null,
      updatedByName: typeof parsed?.updatedByName === "string" ? parsed.updatedByName : null,
      updatedAt: typeof parsed?.updatedAt === "string" ? parsed.updatedAt : null,
    };
  } catch {
    return {
      isOpen: false,
      isFrozen: true,
      updatedByEmail: null,
      updatedByName: null,
      updatedAt: null,
    };
  }
}

async function writePoolStatusFallback(settings: {
  isOpen: boolean;
  updatedByEmail: string | null;
  updatedByName: string | null;
  updatedAt: string;
}): Promise<void> {
  try {
    await fs.mkdir(path.dirname(POOL_SETTINGS_FILE), { recursive: true });
    await fs.writeFile(POOL_SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf8");
  } catch (err) {
    console.warn("[CommunityPool] Could not write settings fallback file:", err);
  }
}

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
        payoutReference VARCHAR(120) NULL,
        payoutAmount DOUBLE NULL,
        payoutMethod VARCHAR(64) NULL,
        paidOutAt DATETIME NULL,
        adminNotes TEXT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pool_user (userId),
        INDEX idx_pool_status (poolStatus, paymentStatus)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const alterCols = [
      "ALTER TABLE community_pool_contributions ADD COLUMN payoutReference VARCHAR(120) NULL",
      "ALTER TABLE community_pool_contributions ADD COLUMN payoutAmount DOUBLE NULL",
      "ALTER TABLE community_pool_contributions ADD COLUMN payoutMethod VARCHAR(64) NULL",
      "ALTER TABLE community_pool_contributions ADD COLUMN paidOutAt DATETIME NULL",
      "ALTER TABLE community_pool_contributions ADD COLUMN adminNotes TEXT NULL",
    ];
    for (const sql of alterCols) {
      await prisma.$executeRawUnsafe(sql).catch(() => {});
    }

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS community_pool_payout_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        bankCode VARCHAR(32) NOT NULL,
        bankName VARCHAR(160) NOT NULL,
        accountNumber VARCHAR(20) NOT NULL,
        accountName VARCHAR(255) NOT NULL,
        paystackRecipientCode VARCHAR(120) NULL,
        autoPayoutEnabled TINYINT(1) NOT NULL DEFAULT 1,
        verified TINYINT(1) NOT NULL DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pool_payout_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS community_pool_settings (
        id INT PRIMARY KEY,
        isOpen TINYINT(1) NOT NULL DEFAULT 0,
        updatedByEmail VARCHAR(320) NULL,
        updatedByName VARCHAR(255) NULL,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    poolSchemaEnsured = true;
  } catch (err) {
    console.warn("[CommunityPool] Schema sync notice:", err);
  }
}

export async function getCommunityPoolStatus(): Promise<PoolStatusSettings> {
  await ensureCommunityPoolSchema();
  try {
    const rows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT isOpen, updatedByEmail, updatedByName, updatedAt
         FROM community_pool_settings
         WHERE id = 1
         LIMIT 1`
      )
      .catch(() => null)) as any[] | null;

    if (Array.isArray(rows) && rows.length > 0) {
      const row = rows[0];
      const isOpen = Number(row.isOpen) === 1 || row.isOpen === true;
      return {
        isOpen,
        isFrozen: !isOpen,
        updatedByEmail: row.updatedByEmail ? String(row.updatedByEmail) : null,
        updatedByName: row.updatedByName ? String(row.updatedByName) : null,
        updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
      };
    }

    const fallback = await readPoolStatusFallback();
    await prisma
      .$executeRawUnsafe(
        `INSERT IGNORE INTO community_pool_settings (id, isOpen, updatedByEmail, updatedByName)
         VALUES (1, ?, ?, ?)`,
        fallback.isOpen ? 1 : 0,
        fallback.updatedByEmail,
        fallback.updatedByName
      )
      .catch(() => {});

    return fallback;
  } catch {
    return readPoolStatusFallback();
  }
}

export async function getCommunityPoolOverviewAction(clientToken?: string) {
  await ensureCommunityPoolSchema();
  const [user, poolStatus] = await Promise.all([
    getCurrentUser(clientToken),
    getCommunityPoolStatus(),
  ]);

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
  let payoutAccount: any = null;
  if (user) {
    const [rows, payoutRows, walletRow] = await Promise.all([
      prisma
        .$queryRawUnsafe<any[]>(
          `SELECT id, reference, userId, amount, tenorMonths, profitRate, expectedProfit, expectedReturn,
                  currency, paymentStatus, poolStatus, provider, paidAt, maturesAt, notes,
                  payoutReference, payoutAmount, payoutMethod, paidOutAt, adminNotes, createdAt
           FROM community_pool_contributions
           WHERE userId = ?
           ORDER BY createdAt DESC
           LIMIT 50`,
          user.id
        )
        .catch(() => []),
      prisma
        .$queryRawUnsafe<any[]>(
          `SELECT id, userId, bankCode, bankName, accountNumber, accountName,
                  paystackRecipientCode, autoPayoutEnabled, verified, updatedAt
           FROM community_pool_payout_accounts
           WHERE userId = ?
           LIMIT 1`,
          user.id
        )
        .catch(() => []),
      prisma.wallet
        .findUnique({
          where: { userId: user.id },
          select: { bankName: true, accountNumber: true, accountName: true },
        })
        .catch(() => null),
    ]);

    myContributions = (rows || []).map((r: any) => ({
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
      payoutReference: r.payoutReference ? String(r.payoutReference) : null,
      payoutAmount: r.payoutAmount !== null && r.payoutAmount !== undefined ? Number(r.payoutAmount) : null,
      payoutMethod: r.payoutMethod ? String(r.payoutMethod) : null,
      paidOutAt: r.paidOutAt ? new Date(r.paidOutAt).toISOString() : null,
      adminNotes: r.adminNotes ? String(r.adminNotes) : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    }));

    const pa = (payoutRows as any[])?.[0];
    if (pa) {
      payoutAccount = {
        bankCode: String(pa.bankCode),
        bankName: String(pa.bankName),
        accountNumber: String(pa.accountNumber),
        accountName: String(pa.accountName),
        paystackRecipientCode: pa.paystackRecipientCode ? String(pa.paystackRecipientCode) : null,
        autoPayoutEnabled: Boolean(pa.autoPayoutEnabled),
        verified: Boolean(pa.verified),
        updatedAt: pa.updatedAt ? new Date(pa.updatedAt).toISOString() : null,
      };
    } else if (walletRow?.bankName && walletRow?.accountNumber && walletRow?.accountName) {
      const matchedBank = NIGERIAN_BANKS.find(
        (b) => b.name.toLowerCase() === walletRow.bankName!.toLowerCase()
      );
      payoutAccount = {
        bankCode: matchedBank?.code || "",
        bankName: walletRow.bankName,
        accountNumber: walletRow.accountNumber,
        accountName: walletRow.accountName,
        paystackRecipientCode: null,
        autoPayoutEnabled: true,
        verified: false,
        updatedAt: null,
      };
    }
  }

  return {
    success: true,
    isPoolOpen: poolStatus.isOpen,
    isFrozen: poolStatus.isFrozen,
    poolStatusUpdatedAt: poolStatus.updatedAt,
    poolStatusUpdatedBy: poolStatus.updatedByName || poolStatus.updatedByEmail,
    poolStats,
    myContributions,
    payoutAccount,
    banks: NIGERIAN_BANKS,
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
  isFrozen?: boolean;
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

    const poolStatus = await getCommunityPoolStatus();
    if (!poolStatus.isOpen) {
      return {
        success: false,
        isFrozen: true,
        error:
          "The Community Pool (12% / 15%) is currently frozen. New contributions will resume once opened by an administrator.",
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

/**
 * Resolve Nigerian Bank Account Name via Paystack Bank Resolve API
 */
export async function resolveNigerianBankAccountAction(input: {
  bankCode: string;
  accountNumber: string;
  clientToken?: string;
}) {
  const user = await getCurrentUser(input.clientToken);
  if (!user) {
    return { success: false, needLogin: true, error: "Please sign in first." };
  }

  const bankCode = String(input.bankCode || "").trim();
  const accountNumber = String(input.accountNumber || "").trim();
  if (!bankCode || !/^\d{10}$/.test(accountNumber)) {
    return {
      success: false,
      error: "Select a bank and enter a valid 10-digit account number.",
    };
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      success: false,
      error: "Paystack bank resolution is unavailable without PAYSTACK_SECRET_KEY. Enter your account name manually.",
    };
  }

  try {
    const res = await fetch(
      `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
      { headers: { Authorization: `Bearer ${secretKey}` } }
    );
    const json = (await res.json().catch(() => null)) as any;
    if (!res.ok || !json?.status || !json?.data?.account_name) {
      return {
        success: false,
        error: json?.message || "Could not verify account number with Paystack. Please double-check the bank and account number.",
      };
    }

    return {
      success: true,
      accountName: String(json.data.account_name),
      accountNumber: String(json.data.account_number || accountNumber),
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Network error verifying bank account.",
    };
  }
}

/**
 * Save Investor Withdrawal Account for Automatic Community Pool Payouts
 */
export async function saveCommunityPoolPayoutAccountAction(input: {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  autoPayoutEnabled?: boolean;
  clientToken?: string;
}) {
  await ensureCommunityPoolSchema();
  const user = await getCurrentUser(input.clientToken);
  if (!user) {
    return { success: false, needLogin: true, error: "Please sign in to save your withdrawal account." };
  }

  const bankCode = String(input.bankCode || "").trim();
  const bankName = String(input.bankName || "").trim();
  const accountNumber = String(input.accountNumber || "").trim();
  const accountName = String(input.accountName || "").trim();
  const autoPayoutEnabled = input.autoPayoutEnabled !== false;

  if (!bankCode || !bankName || !accountName) {
    return { success: false, error: "Bank, account number, and account holder name are all required." };
  }
  if (!/^\d{10}$/.test(accountNumber)) {
    return { success: false, error: "Nigerian bank account number must be exactly 10 digits." };
  }

  let paystackRecipientCode: string | null = null;
  let verified = false;
  let recipientNotice: string | null = null;

  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (secretKey) {
    try {
      const res = await fetch("https://api.paystack.co/transferrecipient", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "nuban",
          name: accountName,
          account_number: accountNumber,
          bank_code: bankCode,
          currency: "NGN",
        }),
      });
      const json = (await res.json().catch(() => null)) as any;
      if (res.ok && json?.status && json?.data?.recipient_code) {
        paystackRecipientCode = String(json.data.recipient_code);
        verified = true;
      } else if (json?.message) {
        recipientNotice = json.message;
      }
    } catch (err: any) {
      recipientNotice = err?.message || "Paystack recipient registration deferred.";
    }
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO community_pool_payout_accounts
       (userId, bankCode, bankName, accountNumber, accountName, paystackRecipientCode, autoPayoutEnabled, verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       bankCode = VALUES(bankCode),
       bankName = VALUES(bankName),
       accountNumber = VALUES(accountNumber),
       accountName = VALUES(accountName),
       paystackRecipientCode = COALESCE(VALUES(paystackRecipientCode), paystackRecipientCode),
       autoPayoutEnabled = VALUES(autoPayoutEnabled),
       verified = VALUES(verified)`,
    user.id,
    bankCode,
    bankName,
    accountNumber,
    accountName,
    paystackRecipientCode,
    autoPayoutEnabled ? 1 : 0,
    verified ? 1 : 0
  );

  // Keep user's wallet withdrawal details synchronized
  await prisma.wallet
    .upsert({
      where: { userId: user.id },
      update: { bankName, accountNumber, accountName },
      create: { userId: user.id, bankName, accountNumber, accountName },
    })
    .catch(() => {});

  try {
    revalidatePath("/workspace");
  } catch {}

  return {
    success: true,
    verified,
    paystackRecipientCode,
    message: verified
      ? "Withdrawal account verified & registered for automatic Paystack payouts."
      : `Withdrawal account saved.${recipientNotice ? ` Note: ${recipientNotice}` : ""}`,
  };
}

async function requireCommunityPoolAdmin(clientToken?: string) {
  const user = await getCurrentUser(clientToken);
  if (!user) throw new Error("Unauthorized: Please sign in.");
  const isOwner =
    user.email === "johnosifriday@gmail.com" || user.email === "johnfridayosi@gmail.com";
  const allowed =
    isOwner ||
    user.role === "admin" ||
    user.role === "super_admin" ||
    canAccessModule(user.adminRole, "community_pool", isOwner);
  if (!allowed) {
    throw new Error("Access denied: Community Pool administration requires Finance or Platform Administrator privileges.");
  }
  return user;
}

async function recordPoolAdminAudit(
  admin: { id: number; name?: string | null; email?: string | null },
  actionType: string,
  targetEntity: string,
  details: string
) {
  try {
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    await prisma.$executeRawUnsafe(
      `INSERT INTO admin_audit_logs (id, adminId, adminName, adminEmail, actionType, category, targetEntity, details, ipAddress)
       VALUES (?, ?, ?, ?, ?, 'Community Pool', ?, ?, '127.0.0.1')`,
      id,
      admin.id,
      admin.name || "Administrator",
      admin.email || "admin@roxtech.org",
      actionType,
      targetEntity,
      details
    );
  } catch {}
}

export async function adminSetCommunityPoolStatusAction(input: {
  isOpen: boolean;
  clientToken?: string;
}) {
  await ensureCommunityPoolSchema();
  const admin = await requireCommunityPoolAdmin(input.clientToken);
  const nextOpen = Boolean(input.isOpen);
  const nowIso = new Date().toISOString();
  const adminEmail = admin.email || "admin@roxtech.org";
  const adminName = admin.name || "Administrator";

  await prisma
    .$executeRawUnsafe(
      `INSERT INTO community_pool_settings (id, isOpen, updatedByEmail, updatedByName, updatedAt)
       VALUES (1, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         isOpen = VALUES(isOpen),
         updatedByEmail = VALUES(updatedByEmail),
         updatedByName = VALUES(updatedByName),
         updatedAt = NOW()`,
      nextOpen ? 1 : 0,
      adminEmail,
      adminName
    )
    .catch((err) => {
      console.warn("[CommunityPool] Failed updating DB pool settings:", err);
    });

  await writePoolStatusFallback({
    isOpen: nextOpen,
    updatedByEmail: adminEmail,
    updatedByName: adminName,
    updatedAt: nowIso,
  });

  await recordPoolAdminAudit(
    admin,
    "financial_adjustment",
    "community-pool-status",
    `${nextOpen ? "Opened" : "Froze"} the Community Pool (12% / 15%) for contributions.`
  );

  revalidatePath("/workspace");
  revalidatePath("/admin");

  return {
    success: true,
    isPoolOpen: nextOpen,
    isFrozen: !nextOpen,
    updatedByEmail: adminEmail,
    updatedByName: adminName,
    updatedAt: nowIso,
    message: nextOpen
      ? "Community Pool is now OPEN. Members can contribute via Paystack."
      : "Community Pool has been FROZEN. New contributions are paused.",
  };
}

export async function adminGetCommunityPoolInvestorsAction(input?: {
  status?: string;
  tenor?: string;
  search?: string;
  clientToken?: string;
}) {
  await ensureCommunityPoolSchema();
  await requireCommunityPoolAdmin(input?.clientToken);
  const poolStatus = await getCommunityPoolStatus();

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT
        c.*,
        u.name AS userName,
        u.email AS userEmail,
        u.membershipTier AS userTier,
        pa.bankCode AS payoutBankCode,
        pa.bankName AS payoutBankName,
        pa.accountNumber AS payoutAccountNumber,
        pa.accountName AS payoutAccountName,
        pa.paystackRecipientCode AS paystackRecipientCode,
        pa.autoPayoutEnabled AS autoPayoutEnabled,
        pa.verified AS payoutAccountVerified,
        w.bankName AS walletBankName,
        w.accountNumber AS walletAccountNumber,
        w.accountName AS walletAccountName
       FROM community_pool_contributions c
       LEFT JOIN users u ON u.id = c.userId
       LEFT JOIN community_pool_payout_accounts pa ON pa.userId = c.userId
       LEFT JOIN wallets w ON w.userId = c.userId
       ORDER BY c.createdAt DESC`
    )
    .catch(() => [])) as any[];

  const nowMs = Date.now();
  const mapped = (rows || []).map((r) => {
    const maturesAtIso = r.maturesAt ? new Date(r.maturesAt).toISOString() : null;
    const isDueForPayout =
      r.paymentStatus === "paid" &&
      (r.poolStatus === "active" || r.poolStatus === "matured") &&
      Boolean(maturesAtIso && new Date(maturesAtIso).getTime() <= nowMs);

    const bankName = r.payoutBankName || r.walletBankName || null;
    const accountNumber = r.payoutAccountNumber || r.walletAccountNumber || null;
    const accountName = r.payoutAccountName || r.walletAccountName || null;

    return {
      id: Number(r.id),
      reference: String(r.reference),
      userId: Number(r.userId),
      memberName: String(r.userName || r.memberName || "Techperty Member"),
      memberEmail: String(r.userEmail || r.memberEmail || ""),
      userTier: String(r.userTier || "free"),
      amount: Number(r.amount),
      tenorMonths: Number(r.tenorMonths),
      profitRate: Number(r.profitRate),
      expectedProfit: Number(r.expectedProfit),
      expectedReturn: Number(r.expectedReturn),
      paymentStatus: String(r.paymentStatus || "pending"),
      poolStatus: String(r.poolStatus || "pending"),
      paidAt: r.paidAt ? new Date(r.paidAt).toISOString() : null,
      maturesAt: maturesAtIso,
      isDueForPayout,
      notes: r.notes ? String(r.notes) : null,
      payoutReference: r.payoutReference ? String(r.payoutReference) : null,
      payoutAmount: r.payoutAmount !== null && r.payoutAmount !== undefined ? Number(r.payoutAmount) : null,
      payoutMethod: r.payoutMethod ? String(r.payoutMethod) : null,
      paidOutAt: r.paidOutAt ? new Date(r.paidOutAt).toISOString() : null,
      adminNotes: r.adminNotes ? String(r.adminNotes) : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
      payoutAccount: bankName && accountNumber && accountName
        ? {
            bankCode: r.payoutBankCode ? String(r.payoutBankCode) : "",
            bankName: String(bankName),
            accountNumber: String(accountNumber),
            accountName: String(accountName),
            paystackRecipientCode: r.paystackRecipientCode ? String(r.paystackRecipientCode) : null,
            autoPayoutEnabled: r.autoPayoutEnabled !== undefined && r.autoPayoutEnabled !== null ? Boolean(r.autoPayoutEnabled) : true,
            verified: Boolean(r.payoutAccountVerified),
          }
        : null,
    };
  });

  const paidRows = mapped.filter((m) => m.paymentStatus === "paid");
  const kpis = {
    totalPrincipal: paidRows.reduce((s, m) => s + m.amount, 0),
    totalExpectedProfit: paidRows.reduce((s, m) => s + m.expectedProfit, 0),
    totalExpectedReturn: paidRows.reduce((s, m) => s + m.expectedReturn, 0),
    paidOutTotal: paidRows
      .filter((m) => m.poolStatus === "paid_out")
      .reduce((s, m) => s + (m.payoutAmount ?? m.expectedReturn), 0),
    activeCount: paidRows.filter((m) => m.poolStatus === "active").length,
    maturedCount: paidRows.filter((m) => m.poolStatus === "matured").length,
    paidOutCount: paidRows.filter((m) => m.poolStatus === "paid_out").length,
    pendingCount: mapped.filter((m) => m.paymentStatus === "pending").length,
    uniqueInvestorsCount: new Set(paidRows.map((m) => m.userId)).size,
    dueForAutoPayoutCount: paidRows.filter(
      (m) => m.isDueForPayout && m.payoutAccount?.autoPayoutEnabled
    ).length,
  };

  let filtered = mapped;
  if (input?.status && input.status !== "all") {
    if (input.status === "due") {
      filtered = filtered.filter((m) => m.isDueForPayout);
    } else if (input.status === "pending" || input.status === "failed") {
      filtered = filtered.filter((m) => m.paymentStatus === input.status);
    } else {
      filtered = filtered.filter((m) => m.poolStatus === input.status);
    }
  }
  if (input?.tenor && input.tenor !== "all") {
    filtered = filtered.filter((m) => String(m.tenorMonths) === String(input.tenor));
  }
  if (input?.search && input.search.trim()) {
    const q = input.search.trim().toLowerCase();
    filtered = filtered.filter(
      (m) =>
        m.memberName.toLowerCase().includes(q) ||
        m.memberEmail.toLowerCase().includes(q) ||
        m.reference.toLowerCase().includes(q) ||
        (m.payoutAccount?.accountNumber || "").includes(q)
    );
  }

  return {
    success: true,
    isPoolOpen: poolStatus.isOpen,
    isFrozen: poolStatus.isFrozen,
    poolStatusUpdatedAt: poolStatus.updatedAt,
    poolStatusUpdatedBy: poolStatus.updatedByName || poolStatus.updatedByEmail,
    kpis,
    contributions: filtered,
  };
}

export async function adminUpdatePoolContributionAction(input: {
  contributionId: number;
  action: "mark_matured" | "cancel" | "save_notes";
  adminNotes?: string;
  clientToken?: string;
}) {
  await ensureCommunityPoolSchema();
  const admin = await requireCommunityPoolAdmin(input.clientToken);

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT * FROM community_pool_contributions WHERE id = ? LIMIT 1`,
      Number(input.contributionId)
    )
    .catch(() => [])) as any[];
  const item = rows?.[0];
  if (!item) {
    return { success: false, error: "Community pool contribution not found." };
  }

  const notesText = input.adminNotes !== undefined ? String(input.adminNotes).trim() : item.adminNotes;

  if (input.action === "save_notes") {
    await prisma.$executeRawUnsafe(
      `UPDATE community_pool_contributions SET adminNotes = ? WHERE id = ?`,
      notesText || null,
      item.id
    );
    await recordPoolAdminAudit(
      admin,
      "financial_adjustment",
      `Pool #${item.id} (${item.reference})`,
      `Updated admin notes on community pool contribution.`
    );
    return { success: true, message: "Admin notes saved." };
  }

  if (input.action === "mark_matured") {
    if (item.paymentStatus !== "paid" || item.poolStatus === "paid_out") {
      return { success: false, error: "Only active paid contributions can be marked as matured." };
    }
    await prisma.$executeRawUnsafe(
      `UPDATE community_pool_contributions SET poolStatus = 'matured', adminNotes = ? WHERE id = ?`,
      notesText || "Marked as matured by administrator",
      item.id
    );
    await recordPoolAdminAudit(
      admin,
      "financial_adjustment",
      `Pool #${item.id} (${item.reference})`,
      `Marked community pool investment of ${formatNaira(Number(item.amount))} as matured (payout due: ${formatNaira(Number(item.expectedReturn))}).`
    );
    return { success: true, message: "Contribution marked as matured." };
  }

  if (input.action === "cancel") {
    if (item.poolStatus === "paid_out") {
      return { success: false, error: "Cannot cancel a contribution that has already been paid out." };
    }
    await prisma.$executeRawUnsafe(
      `UPDATE community_pool_contributions SET poolStatus = 'cancelled', adminNotes = ? WHERE id = ?`,
      notesText || "Cancelled by administrator",
      item.id
    );
    await recordPoolAdminAudit(
      admin,
      "financial_adjustment",
      `Pool #${item.id} (${item.reference})`,
      `Cancelled community pool position ${item.reference}. Reason: ${notesText || "Admin action"}`
    );
    return { success: true, message: "Contribution cancelled." };
  }

  return { success: false, error: "Unsupported action." };
}

export async function executeCommunityPoolPayout(input: {
  contributionId: number;
  mode: "paystack_transfer" | "manual_settlement";
  manualReference?: string;
  adminNotes?: string;
  triggeredByAdmin?: { id: number; name?: string | null; email?: string | null };
}) {
  await ensureCommunityPoolSchema();

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT c.*, pa.bankCode, pa.bankName, pa.accountNumber, pa.accountName, pa.paystackRecipientCode,
              w.bankName AS walletBankName, w.accountNumber AS walletAccountNumber, w.accountName AS walletAccountName
       FROM community_pool_contributions c
       LEFT JOIN community_pool_payout_accounts pa ON pa.userId = c.userId
       LEFT JOIN wallets w ON w.userId = c.userId
       WHERE c.id = ?
       LIMIT 1`,
      Number(input.contributionId)
    )
    .catch(() => [])) as any[];

  const c = rows?.[0];
  if (!c) return { success: false, error: "Contribution not found." };
  if (c.paymentStatus !== "paid") {
    return { success: false, error: "Cannot payout an unpaid contribution." };
  }
  if (c.poolStatus === "paid_out") {
    return { success: true, duplicate: true, message: "Contribution already paid out." };
  }

  const bankName = c.bankName || c.walletBankName;
  const accountNumber = c.accountNumber || c.walletAccountNumber;
  const accountName = c.accountName || c.walletAccountName;
  const bankCode = c.bankCode || NIGERIAN_BANKS.find((b) => b.name === bankName)?.code || "";

  if (!accountNumber || !accountName || !bankName) {
    return {
      success: false,
      error: "Investor has not saved a withdrawal bank account yet.",
    };
  }

  const payoutAmount = Math.round(Number(c.expectedReturn) * 100) / 100;
  let payoutReference =
    input.manualReference?.trim() ||
    `rox_pool_out_${c.id}_${Date.now()}`;

  if (input.mode === "paystack_transfer") {
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!secretKey) {
      return { success: false, error: "Paystack secret key is not configured for automated transfers." };
    }

    let recipientCode = c.paystackRecipientCode ? String(c.paystackRecipientCode) : null;
    if (!recipientCode) {
      if (!bankCode) {
        return {
          success: false,
          error: "Bank code missing for investor withdrawal account. Ask investor to re-save their bank account.",
        };
      }
      const recRes = await fetch("https://api.paystack.co/transferrecipient", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "nuban",
          name: accountName,
          account_number: accountNumber,
          bank_code: bankCode,
          currency: "NGN",
        }),
      });
      const recJson = (await recRes.json().catch(() => null)) as any;
      if (!recRes.ok || !recJson?.status || !recJson?.data?.recipient_code) {
        return {
          success: false,
          error: recJson?.message || "Could not create Paystack transfer recipient for investor.",
        };
      }
      recipientCode = String(recJson.data.recipient_code);
      await prisma
        .$executeRawUnsafe(
          `UPDATE community_pool_payout_accounts SET paystackRecipientCode = ?, verified = 1 WHERE userId = ?`,
          recipientCode,
          Number(c.userId)
        )
        .catch(() => {});
    }

    const transferRes = await fetch("https://api.paystack.co/transfer", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source: "balance",
        amount: Math.round(payoutAmount * 100),
        recipient: recipientCode,
        reference: payoutReference,
        reason: `Techperty Community Pool Maturity Payout (${c.tenorMonths}M · ${Math.round(Number(c.profitRate) * 100)}%)`,
      }),
    });

    const transferJson = (await transferRes.json().catch(() => null)) as any;
    if (!transferRes.ok || !transferJson?.status) {
      const errMsg = transferJson?.message || "Paystack transfer failed.";
      await prisma
        .$executeRawUnsafe(
          `UPDATE community_pool_contributions SET adminNotes = ? WHERE id = ?`,
          `Auto-payout failed: ${errMsg}`,
          c.id
        )
        .catch(() => {});
      return { success: false, error: errMsg };
    }
    if (transferJson?.data?.reference) {
      payoutReference = String(transferJson.data.reference);
    }
  }

  const paidOutAt = new Date();
  await prisma.$executeRawUnsafe(
    `UPDATE community_pool_contributions
     SET poolStatus = 'paid_out',
         payoutReference = ?,
         payoutAmount = ?,
         payoutMethod = ?,
         paidOutAt = ?,
         adminNotes = COALESCE(?, adminNotes)
     WHERE id = ? AND poolStatus <> 'paid_out'`,
    payoutReference,
    payoutAmount,
    input.mode,
    paidOutAt,
    input.adminNotes || null,
    c.id
  );

  const userId = Number(c.userId);
  try {
    await recordLedgerTransaction({
      userId,
      balanceType: "cash",
      entryType: "debit",
      amount: payoutAmount,
      category: "community_pool_payout",
      description: `Community Pool Payout (${input.mode === "paystack_transfer" ? "Paystack Auto-Transfer" : "Manual Settlement"}) to ${bankName} (${accountNumber})`,
      sourceKey: `community-pool-payout:${payoutReference}`,
      metadata: {
        contributionReference: c.reference,
        payoutReference,
        principal: Number(c.amount),
        profit: Number(c.expectedProfit),
        payoutAmount,
        bankName,
        accountNumber,
        accountName,
      },
    });
  } catch {}

  await prisma.notification
    .create({
      data: {
        userId,
        title: `Community Pool Payout Disbursed (${formatNaira(payoutAmount)})`,
        body: `Your ${c.tenorMonths}-month Community Pool investment (${c.reference}) has matured and ${formatNaira(payoutAmount)} (Principal ${formatNaira(Number(c.amount))} + Profit ${formatNaira(Number(c.expectedProfit))}) has been disbursed to ${bankName} (${accountNumber} · ${accountName}). Ref: ${payoutReference}.`,
      },
    })
    .catch(() => {});

  if (input.triggeredByAdmin) {
    await recordPoolAdminAudit(
      input.triggeredByAdmin,
      "financial_adjustment",
      `Pool #${c.id} (${c.reference})`,
      `Disbursed ${formatNaira(payoutAmount)} via ${input.mode} to ${bankName} (${accountNumber}). Payout Ref: ${payoutReference}`
    );
  }

  try {
    revalidatePath("/workspace");
    revalidatePath("/admin");
  } catch {}

  return {
    success: true,
    payoutReference,
    payoutAmount,
    message: `Payout of ${formatNaira(payoutAmount)} processed to ${bankName} (${accountNumber}).`,
  };
}

export async function adminExecutePoolPayoutAction(input: {
  contributionId: number;
  mode: "paystack_transfer" | "manual_settlement";
  manualReference?: string;
  adminNotes?: string;
  clientToken?: string;
}) {
  const admin = await requireCommunityPoolAdmin(input.clientToken);
  return executeCommunityPoolPayout({
    contributionId: input.contributionId,
    mode: input.mode,
    manualReference: input.manualReference,
    adminNotes: input.adminNotes,
    triggeredByAdmin: admin,
  });
}

/**
 * Automatic Maturity Payout Processor (called by Admin batch action or /api/cron/pool-payouts)
 */
export async function processMaturedCommunityPoolPayoutsAction(input?: {
  triggeredByAdmin?: { id: number; name?: string | null; email?: string | null };
}) {
  await ensureCommunityPoolSchema();

  const dueRows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT c.id, c.reference
       FROM community_pool_contributions c
       INNER JOIN community_pool_payout_accounts pa ON pa.userId = c.userId
       WHERE c.paymentStatus = 'paid'
         AND c.poolStatus IN ('active', 'matured')
         AND c.maturesAt IS NOT NULL
         AND c.maturesAt <= NOW()
         AND pa.autoPayoutEnabled = 1
       ORDER BY c.maturesAt ASC`
    )
    .catch(() => [])) as any[];

  const results: any[] = [];
  let succeeded = 0;
  let failed = 0;

  for (const row of dueRows) {
    const res = await executeCommunityPoolPayout({
      contributionId: Number(row.id),
      mode: "paystack_transfer",
      adminNotes: "Automatic maturity payout via Paystack",
      triggeredByAdmin: input?.triggeredByAdmin,
    });
    if (res.success) succeeded++;
    else failed++;
    results.push({ id: row.id, reference: row.reference, ...res });
  }

  return {
    success: true,
    processed: dueRows.length,
    succeeded,
    failed,
    results,
  };
}

