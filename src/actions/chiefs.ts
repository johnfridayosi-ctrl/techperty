"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { saveCardAuthorization, type PaystackAuthorizationData } from "@/lib/paystack";
import { recordLedgerTransaction } from "@/lib/financial-ledger";
import {
  CHIEFS_DEFAULT_FX_RATE,
  CHIEFS_DONATION_USD,
  TWELVE_CHIEF_SEATS,
  formatNairaWhole,
  formatUsd,
  resolveMemberCode,
  type ChiefSeatRecord,
} from "@/lib/chiefs-constants";
import { revalidatePath } from "next/cache";

let chiefsSchemaEnsured = false;

function getUsdToNgnRate(): number {
  const parsed = Number(process.env.CHIEFS_USD_TO_NGN_RATE || CHIEFS_DEFAULT_FX_RATE);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : CHIEFS_DEFAULT_FX_RATE;
}

export async function ensureChiefsSchema(): Promise<void> {
  if (chiefsSchemaEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS council_chiefs_seats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        seatNumber INT NOT NULL UNIQUE,
        seatTitle VARCHAR(120) NOT NULL,
        governancePortfolio VARCHAR(180) NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'vacant',
        userId INT NULL,
        memberName VARCHAR(255) NULL,
        memberEmail VARCHAR(320) NULL,
        membershipCode VARCHAR(64) NULL,
        donationUsd DOUBLE NOT NULL DEFAULT 2000,
        donationNgn DOUBLE NOT NULL DEFAULT 0,
        paymentReference VARCHAR(120) NULL,
        pendingUserId INT NULL,
        pendingReference VARCHAR(120) NULL,
        pendingStartedAt DATETIME NULL,
        pledgeStatement TEXT NULL,
        securedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_chiefs_status (status),
        INDEX idx_chiefs_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS council_chiefs_donations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(120) NOT NULL UNIQUE,
        seatNumber INT NOT NULL,
        userId INT NOT NULL,
        memberName VARCHAR(255) NULL,
        memberEmail VARCHAR(320) NULL,
        membershipCode VARCHAR(64) NOT NULL,
        donationUsd DOUBLE NOT NULL DEFAULT 2000,
        donationNgn DOUBLE NOT NULL DEFAULT 0,
        currency VARCHAR(16) NOT NULL DEFAULT 'NGN',
        paymentStatus VARCHAR(32) NOT NULL DEFAULT 'pending',
        provider VARCHAR(32) NOT NULL DEFAULT 'paystack',
        pledgeStatement TEXT NULL,
        paidAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_chiefs_don_seat (seatNumber),
        INDEX idx_chiefs_don_user (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    for (const seat of TWELVE_CHIEF_SEATS) {
      await prisma.$executeRawUnsafe(
        `INSERT IGNORE INTO council_chiefs_seats (seatNumber, seatTitle, governancePortfolio, status, donationUsd)
         VALUES (?, ?, ?, 'vacant', ?)`,
        seat.seatNumber,
        seat.seatTitle,
        seat.governancePortfolio,
        CHIEFS_DONATION_USD
      );
    }

    chiefsSchemaEnsured = true;
  } catch (err) {
    console.warn("[Chiefs] Schema sync notice:", err);
  }
}

async function releaseExpiredPendingHolds(): Promise<void> {
  await prisma
    .$executeRawUnsafe(
      `UPDATE council_chiefs_seats
       SET pendingUserId = NULL,
           pendingReference = NULL,
           pendingStartedAt = NULL,
           status = 'vacant'
       WHERE status = 'pending'
         AND pendingStartedAt IS NOT NULL
         AND pendingStartedAt < DATE_SUB(NOW(), INTERVAL 20 MINUTE)`
    )
    .catch(() => {});
}

export async function getChiefStatusForUser(userId?: number | null) {
  if (!userId) return null;
  await ensureChiefsSchema();
  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT seatNumber, seatTitle, governancePortfolio, membershipCode, donationUsd, securedAt
       FROM council_chiefs_seats
       WHERE userId = ? AND status = 'occupied'
       LIMIT 1`,
      userId
    )
    .catch(() => [])) as any[];
  const row = rows?.[0];
  if (!row) return null;
  return {
    seatNumber: Number(row.seatNumber),
    seatTitle: String(row.seatTitle),
    governancePortfolio: String(row.governancePortfolio),
    membershipCode: String(row.membershipCode || resolveMemberCode({ id: userId })),
    donationUsd: Number(row.donationUsd || CHIEFS_DONATION_USD),
    securedAt: row.securedAt ? new Date(row.securedAt).toISOString() : null,
  };
}

export async function getChiefsCouncilOverviewAction(clientToken?: string) {
  await ensureChiefsSchema();
  await releaseExpiredPendingHolds();
  const user = await getCurrentUser(clientToken);
  const fxRate = getUsdToNgnRate();
  const donationNgn = Math.round(CHIEFS_DONATION_USD * fxRate);

  const dbRows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT s.*, u.referralCode AS userReferralCode
       FROM council_chiefs_seats s
       LEFT JOIN users u ON u.id = s.userId
       ORDER BY s.seatNumber ASC`
    )
    .catch(() => [])) as any[];

  const rowBySeat = new Map<number, any>();
  for (const row of dbRows) {
    rowBySeat.set(Number(row.seatNumber), row);
  }

  const seats: ChiefSeatRecord[] = TWELVE_CHIEF_SEATS.map((def) => {
    const row = rowBySeat.get(def.seatNumber);
    const statusRaw = String(row?.status || "vacant").toLowerCase();
    const isOccupied = statusRaw === "occupied" && Boolean(row?.userId);
    const isPending = !isOccupied && statusRaw === "pending" && Boolean(row?.pendingStartedAt);
    const uid = row?.userId ? Number(row.userId) : null;

    const code = isOccupied
      ? (row?.membershipCode && String(row.membershipCode).trim()) ||
        resolveMemberCode({ id: uid, referralCode: row?.userReferralCode })
      : null;

    return {
      seatNumber: def.seatNumber,
      seatTitle: String(row?.seatTitle || def.seatTitle),
      governancePortfolio: String(row?.governancePortfolio || def.governancePortfolio),
      status: isOccupied ? "occupied" : isPending ? "pending" : "vacant",
      userId: uid,
      memberName: isOccupied ? row?.memberName || "Honored Chief" : null,
      membershipCode: code,
      donationUsd: Number(row?.donationUsd || CHIEFS_DONATION_USD),
      donationNgn: Number(row?.donationNgn || donationNgn),
      pledgeStatement: isOccupied ? row?.pledgeStatement || null : null,
      securedAt: isOccupied && row?.securedAt ? new Date(row.securedAt).toISOString() : null,
      pendingHoldActive: isPending,
      isCurrentUser: Boolean(user && uid === user.id),
    };
  });

  const occupiedCount = seats.filter((s) => s.status === "occupied").length;
  const vacantCount = TWELVE_CHIEF_SEATS.length - occupiedCount;
  const currentUserSeat = user ? seats.find((s) => s.userId === user.id) || null : null;

  let currentUserCode: string | null = null;
  if (user) {
    const uRow = await prisma.user
      .findUnique({ where: { id: user.id }, select: { id: true, referralCode: true } })
      .catch(() => null);
    currentUserCode = resolveMemberCode({ id: user.id, referralCode: uRow?.referralCode });
  }

  return {
    success: true,
    seats,
    summary: {
      totalSeats: TWELVE_CHIEF_SEATS.length,
      occupiedCount,
      vacantCount,
      donationUsd: CHIEFS_DONATION_USD,
      donationNgn,
      fxRate,
      totalEndowmentUsd: occupiedCount * CHIEFS_DONATION_USD,
    },
    currentUserSeat,
    currentUserCode,
  };
}

export async function initializeChiefSeatDonationAction(input: {
  seatNumber: number;
  pledgeStatement?: string;
  callbackUrl: string;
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
    await ensureChiefsSchema();
    await releaseExpiredPendingHolds();

    const user = await getCurrentUser(input.clientToken);
    if (!user) {
      return {
        success: false,
        needLogin: true,
        error: "Please sign in to your member account before claiming a Council of 12 Chiefs seat.",
      };
    }

    const seatNumber = Number(input.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 12) {
      return {
        success: false,
        error: "Please select a valid Council seat between Chair 1 and Chair 12.",
      };
    }

    const userEmail = (user.email || "").trim().toLowerCase();
    if (!userEmail || !userEmail.includes("@")) {
      return {
        success: false,
        error: "A valid email address on your account is required for Paystack settlement.",
      };
    }

    // Check if member already occupies a seat
    const existingMemberSeat = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT seatNumber, seatTitle FROM council_chiefs_seats WHERE userId = ? AND status = 'occupied' LIMIT 1`,
        user.id
      )
      .catch(() => [])) as any[];
    if (existingMemberSeat?.[0]) {
      return {
        success: false,
        error: `You already hold Chair ${existingMemberSeat[0].seatNumber} (${existingMemberSeat[0].seatTitle}). Each Chief may hold one Council seat.`,
      };
    }

    // Verify target seat availability
    const targetRows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT * FROM council_chiefs_seats WHERE seatNumber = ? LIMIT 1`,
        seatNumber
      )
      .catch(() => [])) as any[];
    const seatRow = targetRows?.[0];
    if (!seatRow) {
      return { success: false, error: "Council seat record not found." };
    }
    if (seatRow.status === "occupied" && seatRow.userId) {
      return {
        success: false,
        error: `Chair ${seatNumber} is already occupied by Chief ${seatRow.membershipCode || "ROX"}. Please select another open chair.`,
      };
    }
    if (
      seatRow.status === "pending" &&
      seatRow.pendingUserId &&
      Number(seatRow.pendingUserId) !== user.id
    ) {
      return {
        success: false,
        error: `Chair ${seatNumber} currently has an active reservation checkout in progress. Please choose another chair or try again shortly.`,
      };
    }

    const dbUser = await prisma.user
      .findUnique({ where: { id: user.id }, select: { id: true, name: true, referralCode: true } })
      .catch(() => null);
    const membershipCode = resolveMemberCode({
      id: user.id,
      referralCode: dbUser?.referralCode || (user as any).referralCode,
    });
    const memberName = (dbUser?.name || user.name || "Honored Chief").trim();

    const fxRate = getUsdToNgnRate();
    const donationNgn = Math.round(CHIEFS_DONATION_USD * fxRate);
    const cleanPledge = input.pledgeStatement
      ? String(input.pledgeStatement).trim().slice(0, 400)
      : null;

    const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const reference = `rox_chief_${seatNumber}_${user.id}_${Date.now()}_${suffix}`;

    // Place seat reservation hold & log donation intent
    await prisma.$executeRawUnsafe(
      `UPDATE council_chiefs_seats
       SET status = 'pending',
           pendingUserId = ?,
           pendingReference = ?,
           pendingStartedAt = NOW()
       WHERE seatNumber = ? AND status <> 'occupied'`,
      user.id,
      reference,
      seatNumber
    );

    await prisma.$executeRawUnsafe(
      `INSERT INTO council_chiefs_donations (
        reference, seatNumber, userId, memberName, memberEmail, membershipCode,
        donationUsd, donationNgn, currency, paymentStatus, provider, pledgeStatement
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'NGN', 'pending', 'paystack', ?)`,
      reference,
      seatNumber,
      user.id,
      memberName,
      userEmail,
      membershipCode,
      CHIEFS_DONATION_USD,
      donationNgn,
      cleanPledge
    );

    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (!secretKey) {
      // Local test/mock simulation when PAYSTACK_SECRET_KEY is not configured
      await confirmChiefSeatPayment({
        reference,
        verifiedAmountNgn: donationNgn,
      });

      return {
        success: true,
        authorization_url: `${input.callbackUrl}?chiefs_status=success&ref=${encodeURIComponent(reference)}&seat=${seatNumber}`,
        access_code: "mock_chief_access",
        reference,
      };
    }

    const amountInKobo = Math.round(donationNgn * 100);
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: userEmail,
        amount: amountInKobo,
        currency: "NGN",
        reference,
        callback_url: input.callbackUrl,
        metadata: {
          kind: "chiefs_seat",
          seatNumber,
          userId: user.id,
          membershipCode,
          donationUsd: CHIEFS_DONATION_USD,
          donationNgn,
        },
      }),
    });

    const body = (await response.json().catch(() => null)) as any;
    if (!response.ok || !body?.status || !body?.data?.authorization_url) {
      await markChiefSeatDonationFailed(reference);
      return {
        success: false,
        error: body?.message || "Paystack could not initialize the $2,000 Chief seat donation.",
      };
    }

    return {
      success: true,
      authorization_url: body.data.authorization_url,
      access_code: body.data.access_code,
      reference,
    };
  } catch (err: any) {
    console.error("[Chiefs] Initialize error:", err);
    return {
      success: false,
      error: err?.message || "Failed to initialize Council seat reservation.",
    };
  }
}

export async function confirmChiefSeatPayment(input: {
  reference: string;
  verifiedAmountNgn?: number;
  authorization?: PaystackAuthorizationData;
}) {
  await ensureChiefsSchema();
  const reference = String(input.reference || "").trim();
  if (!reference) throw new Error("Missing transaction reference.");

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT * FROM council_chiefs_donations WHERE reference = ? LIMIT 1`,
      reference
    )
    .catch(() => [])) as any[];
  const donation = rows?.[0];
  if (!donation) {
    throw new Error(`Council Chief donation record not found for reference ${reference}.`);
  }

  const seatNumber = Number(donation.seatNumber);
  const userId = Number(donation.userId);
  const expectedNgn = Number(donation.donationNgn || 0);

  if (donation.paymentStatus === "paid") {
    return {
      success: true,
      duplicate: true,
      seatNumber,
      membershipCode: String(donation.membershipCode),
    };
  }

  if (
    typeof input.verifiedAmountNgn === "number" &&
    expectedNgn > 0 &&
    input.verifiedAmountNgn + 1 < expectedNgn
  ) {
    throw new Error(
      `Verified Paystack amount (${formatNairaWhole(input.verifiedAmountNgn)}) is below the required ${formatUsd(CHIEFS_DONATION_USD)} (${formatNairaWhole(expectedNgn)}) seat endowment.`
    );
  }

  // Ensure seat isn't already occupied by another Chief
  const seatRows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT status, userId FROM council_chiefs_seats WHERE seatNumber = ? LIMIT 1`,
      seatNumber
    )
    .catch(() => [])) as any[];
  const currentSeat = seatRows?.[0];
  if (currentSeat?.status === "occupied" && Number(currentSeat.userId) !== userId) {
    throw new Error(`Chair ${seatNumber} was already secured by another Chief.`);
  }

  const now = new Date();
  await prisma.$executeRawUnsafe(
    `UPDATE council_chiefs_donations
     SET paymentStatus = 'paid', paidAt = ?
     WHERE reference = ? AND paymentStatus <> 'paid'`,
    now,
    reference
  );

  await prisma.$executeRawUnsafe(
    `UPDATE council_chiefs_seats
     SET status = 'occupied',
         userId = ?,
         memberName = ?,
         memberEmail = ?,
         membershipCode = ?,
         donationUsd = ?,
         donationNgn = ?,
         paymentReference = ?,
         pledgeStatement = ?,
         securedAt = ?,
         pendingUserId = NULL,
         pendingReference = NULL,
         pendingStartedAt = NULL
     WHERE seatNumber = ?`,
    userId,
    donation.memberName || "Honored Chief",
    donation.memberEmail || null,
    donation.membershipCode,
    Number(donation.donationUsd || CHIEFS_DONATION_USD),
    expectedNgn,
    reference,
    donation.pledgeStatement || null,
    now,
    seatNumber
  );

  // Persist user's referral/membership code if blank
  await prisma
    .$executeRawUnsafe(
      `UPDATE users SET referralCode = ? WHERE id = ? AND (referralCode IS NULL OR referralCode = '' OR referralCode = 'ROX-MEMBERSHIP')`,
      donation.membershipCode,
      userId
    )
    .catch(() => {});

  const existingPayment = await prisma.payment
    .findFirst({ where: { idempotencyKey: reference } })
    .catch(() => null);
  if (!existingPayment) {
    await prisma.payment
      .create({
        data: {
          userId,
          amount: Math.round(expectedNgn),
          currency: "NGN",
          status: "success",
          provider: "paystack",
          idempotencyKey: reference,
        },
      })
      .catch(() => {});
  }

  try {
    await recordLedgerTransaction({
      userId,
      balanceType: "cash",
      entryType: "credit",
      amount: expectedNgn,
      category: "chiefs_seat_donation",
      description: `Council of 12 Chiefs · Chair ${seatNumber} (${donation.membershipCode}) · ${formatUsd(CHIEFS_DONATION_USD)} Endowment`,
      sourceKey: `chiefs-seat:${reference}`,
      metadata: {
        reference,
        seatNumber,
        membershipCode: donation.membershipCode,
        donationUsd: CHIEFS_DONATION_USD,
        donationNgn: expectedNgn,
      },
    });
  } catch (e) {
    console.warn("[Chiefs] Financial ledger notice:", e);
  }

  const seatDef = TWELVE_CHIEF_SEATS.find((s) => s.seatNumber === seatNumber);
  await prisma.notification
    .create({
      data: {
        userId,
        title: `Royal Investiture Confirmed · Chair ${seatNumber}`,
        body: `All hail! Your ${formatUsd(CHIEFS_DONATION_USD)} endowment (${reference}) is confirmed. You now hold ${seatDef?.seatTitle || `Chair ${seatNumber}`} with Membership Code ${donation.membershipCode} on the Council of 12 Chiefs.`,
      },
    })
    .catch(() => {});

  if (input.authorization && input.authorization.reusable && userId) {
    await saveCardAuthorization(userId, input.authorization).catch(() => {});
  }

  try {
    revalidatePath("/workspace");
  } catch {}

  return {
    success: true,
    duplicate: false,
    seatNumber,
    membershipCode: String(donation.membershipCode),
    seatTitle: seatDef?.seatTitle || `Chair ${seatNumber}`,
  };
}

export async function markChiefSeatDonationFailed(reference: string) {
  await ensureChiefsSchema();
  const cleanRef = String(reference || "").trim();
  if (!cleanRef) return;

  await prisma
    .$executeRawUnsafe(
      `UPDATE council_chiefs_donations SET paymentStatus = 'failed' WHERE reference = ? AND paymentStatus = 'pending'`,
      cleanRef
    )
    .catch(() => {});

  await prisma
    .$executeRawUnsafe(
      `UPDATE council_chiefs_seats
       SET status = 'vacant', pendingUserId = NULL, pendingReference = NULL, pendingStartedAt = NULL
       WHERE pendingReference = ? AND status = 'pending'`,
      cleanRef
    )
    .catch(() => {});
}

export async function verifyChiefSeatPaymentAction(input: {
  reference: string;
  clientToken?: string;
}) {
  await ensureChiefsSchema();
  const user = await getCurrentUser(input.clientToken);
  const reference = String(input.reference || "").trim();
  if (!reference) {
    return { success: false, error: "Missing transaction reference." };
  }

  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT * FROM council_chiefs_donations WHERE reference = ? LIMIT 1`,
      reference
    )
    .catch(() => [])) as any[];
  const donation = rows?.[0];
  if (!donation) {
    return { success: false, error: "Council Chief seat reservation not found." };
  }

  if (user && Number(donation.userId) !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized to verify this seat donation." };
  }

  if (donation.paymentStatus === "paid") {
    return {
      success: true,
      alreadyConfirmed: true,
      seatNumber: Number(donation.seatNumber),
      membershipCode: String(donation.membershipCode),
    };
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey) {
    // Local mock confirmation if verified after test redirect
    const confirmed = await confirmChiefSeatPayment({
      reference,
      verifiedAmountNgn: Number(donation.donationNgn || 0),
    });
    return {
      success: true,
      seatNumber: confirmed.seatNumber,
      membershipCode: confirmed.membershipCode,
      seatTitle: confirmed.seatTitle,
    };
  }

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
    }
  );
  const body = (await res.json().catch(() => null)) as any;
  if (!res.ok || !body?.status || !body?.data) {
    return {
      success: false,
      error: body?.message || "Could not verify Paystack transaction.",
    };
  }

  if (body.data.status !== "success") {
    await markChiefSeatDonationFailed(reference);
    return {
      success: false,
      error: body.data.gateway_response || `Payment status is ${body.data.status}.`,
    };
  }

  const verifiedAmountNgn = body.data.amount ? Number(body.data.amount) / 100 : undefined;
  const confirmed = await confirmChiefSeatPayment({
    reference,
    verifiedAmountNgn,
    authorization: body.data.authorization,
  });

  return {
    success: true,
    seatNumber: confirmed.seatNumber,
    membershipCode: confirmed.membershipCode,
    seatTitle: confirmed.seatTitle,
  };
}
