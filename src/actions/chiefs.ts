"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { saveCardAuthorization, type PaystackAuthorizationData } from "@/lib/paystack";
import { recordLedgerTransaction } from "@/lib/financial-ledger";
import { canAccessModule, type AdminRoleKey } from "@/lib/admin-constants";
import {
  CHIEFS_DEFAULT_FX_RATE,
  CHIEFS_DONATION_USD,
  TWELVE_CHIEF_SEATS,
  formatNairaWhole,
  formatUsd,
  resolveMemberCode,
  type ChiefSeatInterestRecord,
  type ChiefSeatRecord,
} from "@/lib/chiefs-constants";
import { revalidatePath } from "next/cache";

let chiefsSchemaEnsured = false;

function getUsdToNgnRate(): number {
  const parsed = Number(process.env.CHIEFS_USD_TO_NGN_RATE || CHIEFS_DEFAULT_FX_RATE);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : CHIEFS_DEFAULT_FX_RATE;
}

function checkIsAdmin(user: any): boolean {
  if (!user) return false;
  const isOwner =
    user.email === "johnosifriday@gmail.com" || user.email === "johnfridayosi@gmail.com";
  const adminRole = (
    user.adminRole ||
    (user.role === "admin" ? "super_admin" : user.role) ||
    "member"
  ) as AdminRoleKey;
  return (
    isOwner ||
    user.role === "admin" ||
    user.role === "super_admin" ||
    canAccessModule(adminRole, "chiefs_council", isOwner)
  );
}

function checkIsAdminOrPro(user: any): boolean {
  if (!user) return false;
  if (checkIsAdmin(user)) return true;
  const tier = String(user.membershipTier || "").trim().toLowerCase();
  return tier === "pro" || tier === "core";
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
      CREATE TABLE IF NOT EXISTS council_chiefs_interests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        seatNumber INT NOT NULL,
        userId INT NOT NULL,
        memberName VARCHAR(255) NULL,
        memberEmail VARCHAR(320) NULL,
        membershipCode VARCHAR(64) NOT NULL,
        pledgeStatement TEXT NULL,
        motivationNote TEXT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'pending',
        adminNotes TEXT NULL,
        reviewedBy INT NULL,
        reviewedByName VARCHAR(255) NULL,
        reviewedAt DATETIME NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_chief_interest_user_seat (userId, seatNumber),
        INDEX idx_chief_interest_status (status),
        INDEX idx_chief_interest_seat (seatNumber)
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

    // Ensure Chair 5 is assigned to johnosifriday@gmail.com
    try {
      const ownerUsers = (await prisma.$queryRawUnsafe<any[]>(
        `SELECT id, name, email, referralCode FROM users WHERE LOWER(email) = 'johnosifriday@gmail.com' LIMIT 1`
      ).catch(() => [])) as any[];
      const ownerUser = ownerUsers?.[0];

      const seat5Rows = (await prisma.$queryRawUnsafe<any[]>(
        `SELECT status, userId, memberEmail FROM council_chiefs_seats WHERE seatNumber = 5 LIMIT 1`
      ).catch(() => [])) as any[];
      const seat5 = seat5Rows?.[0];

      const isSeat5Vacant = !seat5 || seat5.status === "vacant";
      const isSeat5OwnerNeedingLink =
        seat5 &&
        seat5.status === "occupied" &&
        String(seat5.memberEmail || "").toLowerCase() === "johnosifriday@gmail.com" &&
        !seat5.userId &&
        Boolean(ownerUser?.id);

      if (isSeat5Vacant || isSeat5OwnerNeedingLink) {
        const ownerCode = ownerUser
          ? resolveMemberCode({ id: Number(ownerUser.id), referralCode: ownerUser.referralCode })
          : "ROX-1001";
        const ownerName = (ownerUser?.name || "John Friday").trim();
        await prisma.$executeRawUnsafe(
          `UPDATE council_chiefs_seats
           SET status = 'occupied',
               userId = ?,
               memberName = ?,
               memberEmail = 'johnosifriday@gmail.com',
               membershipCode = ?,
               paymentReference = COALESCE(paymentReference, 'chief_assign_seat5_owner'),
               pledgeStatement = COALESCE(pledgeStatement, 'Co-decision stewardship for productive industry, utility infrastructure, and lasting builder empowerment.'),
               securedAt = COALESCE(securedAt, NOW()),
               pendingUserId = NULL,
               pendingReference = NULL,
               pendingStartedAt = NULL
           WHERE seatNumber = 5`,
          ownerUser?.id ? Number(ownerUser.id) : null,
          ownerName,
          ownerCode
        );

        if (ownerUser?.id) {
          await prisma
            .$executeRawUnsafe(
              `UPDATE users SET referralCode = ? WHERE id = ? AND (referralCode IS NULL OR referralCode = '' OR referralCode = 'ROX-MEMBERSHIP')`,
              ownerCode,
              Number(ownerUser.id)
            )
            .catch(() => {});
        }
      }
    } catch (seatAssignErr) {
      console.warn("[Chiefs] Chair 5 assignment sync notice:", seatAssignErr);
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
      `SELECT seatNumber, seatTitle, governancePortfolio, membershipCode, securedAt
       FROM council_chiefs_seats
       WHERE status = 'occupied'
         AND (userId = ? OR LOWER(memberEmail) = (SELECT LOWER(email) FROM users WHERE id = ? LIMIT 1))
       LIMIT 1`,
      userId,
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
    securedAt: row.securedAt ? new Date(row.securedAt).toISOString() : null,
  };
}

export async function getChiefsCouncilOverviewAction(clientToken?: string) {
  await ensureChiefsSchema();
  await releaseExpiredPendingHolds();
  const user = await getCurrentUser(clientToken);
  if (!user || !checkIsAdminOrPro(user)) {
    return {
      success: false,
      restricted: true,
      error: "Council of 12 Chiefs is accessible only to Admin and Pro members.",
      seats: [],
      myInterests: [],
      summary: {
        totalSeats: TWELVE_CHIEF_SEATS.length,
        occupiedCount: 0,
        vacantCount: TWELVE_CHIEF_SEATS.length,
        canSeeAmount: false,
        donationUsd: null,
        donationNgn: null,
        fxRate: null,
        totalEndowmentUsd: null,
      },
      currentUserSeat: null,
      currentUserCode: null,
    };
  }
  const fxRate = getUsdToNgnRate();
  const donationNgn = Math.round(CHIEFS_DONATION_USD * fxRate);
  const isViewerAdmin = checkIsAdmin(user);

  const dbRows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT s.*, u.referralCode AS userReferralCode
       FROM council_chiefs_seats s
       LEFT JOIN users u ON u.id = s.userId
       ORDER BY s.seatNumber ASC`
    )
    .catch(() => [])) as any[];

  let myInterests: ChiefSeatInterestRecord[] = [];
  if (user) {
    const interestRows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT id, seatNumber, status, pledgeStatement, motivationNote, adminNotes, reviewedAt, createdAt
         FROM council_chiefs_interests
         WHERE userId = ?
         ORDER BY updatedAt DESC`,
        user.id
      )
      .catch(() => [])) as any[];
    myInterests = interestRows.map((r) => ({
      id: Number(r.id),
      seatNumber: Number(r.seatNumber),
      status: String(r.status || "pending") as "pending" | "approved" | "rejected",
      pledgeStatement: r.pledgeStatement || null,
      motivationNote: r.motivationNote || null,
      adminNotes: r.adminNotes || null,
      reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    }));
  }

  const interestBySeat = new Map<number, ChiefSeatInterestRecord>();
  for (const intr of myInterests) {
    interestBySeat.set(intr.seatNumber, intr);
  }

  const rowBySeat = new Map<number, any>();
  for (const row of dbRows) {
    rowBySeat.set(Number(row.seatNumber), row);
  }

  const hasAnyApprovedInterest = myInterests.some((i) => i.status === "approved");
  const viewerEmail = (user?.email || "").trim().toLowerCase();
  const isUserAlreadyChief = Boolean(
    user &&
      dbRows.some(
        (r) =>
          r.status === "occupied" &&
          (Number(r.userId) === user.id ||
            (viewerEmail && String(r.memberEmail || "").toLowerCase() === viewerEmail))
      )
  );
  const canSeeAmount = isViewerAdmin || hasAnyApprovedInterest || isUserAlreadyChief;

  const seats: ChiefSeatRecord[] = TWELVE_CHIEF_SEATS.map((def) => {
    const row = rowBySeat.get(def.seatNumber);
    const statusRaw = String(row?.status || "vacant").toLowerCase();
    const isOccupied = statusRaw === "occupied" && (Boolean(row?.userId) || Boolean(row?.memberEmail));
    const isPending = !isOccupied && statusRaw === "pending" && Boolean(row?.pendingStartedAt);
    const uid = row?.userId ? Number(row.userId) : null;
    const isViewerSeat = Boolean(
      user &&
        (uid === user.id ||
          (viewerEmail && String(row?.memberEmail || "").toLowerCase() === viewerEmail))
    );
    const seatInterest = interestBySeat.get(def.seatNumber);
    const seatApprovedForViewer = seatInterest?.status === "approved" || isViewerAdmin || isViewerSeat;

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
      donationUsd: seatApprovedForViewer ? Number(row?.donationUsd || CHIEFS_DONATION_USD) : null,
      donationNgn: seatApprovedForViewer ? Number(row?.donationNgn || donationNgn) : null,
      amountRevealed: Boolean(seatApprovedForViewer),
      pledgeStatement: isOccupied ? row?.pledgeStatement || null : null,
      securedAt: isOccupied && row?.securedAt ? new Date(row.securedAt).toISOString() : null,
      pendingHoldActive: isPending,
      isCurrentUser: isViewerSeat,
      myInterestStatus: seatInterest ? seatInterest.status : "none",
    };
  });

  const occupiedCount = seats.filter((s) => s.status === "occupied").length;
  const vacantCount = TWELVE_CHIEF_SEATS.length - occupiedCount;
  const currentUserSeat = user ? seats.find((s) => s.isCurrentUser) || null : null;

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
    myInterests,
    summary: {
      totalSeats: TWELVE_CHIEF_SEATS.length,
      occupiedCount,
      vacantCount,
      canSeeAmount,
      donationUsd: canSeeAmount ? CHIEFS_DONATION_USD : null,
      donationNgn: canSeeAmount ? donationNgn : null,
      fxRate: canSeeAmount ? fxRate : null,
      totalEndowmentUsd: canSeeAmount ? occupiedCount * CHIEFS_DONATION_USD : null,
    },
    currentUserSeat,
    currentUserCode,
  };
}

export async function submitChiefSeatInterestAction(input: {
  seatNumber: number;
  pledgeStatement?: string;
  motivationNote?: string;
  clientToken?: string;
}): Promise<{
  success: boolean;
  alreadyApproved?: boolean;
  message?: string;
  error?: string;
  needLogin?: boolean;
}> {
  try {
    await ensureChiefsSchema();
    const user = await getCurrentUser(input.clientToken);
    if (!user) {
      return {
        success: false,
        needLogin: true,
        error: "Please sign in to submit an interest request for the Council of 12 Chiefs.",
      };
    }

    if (!checkIsAdminOrPro(user)) {
      return {
        success: false,
        error: "Council of 12 Chiefs is restricted to Admin and Pro members.",
      };
    }

    const seatNumber = Number(input.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 12) {
      return { success: false, error: "Please select a valid chair between Chair 01 and Chair 12." };
    }

    const existingMemberSeat = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT seatNumber, seatTitle FROM council_chiefs_seats WHERE userId = ? AND status = 'occupied' LIMIT 1`,
        user.id
      )
      .catch(() => [])) as any[];
    if (existingMemberSeat?.[0]) {
      return {
        success: false,
        error: `You already hold Chair ${existingMemberSeat[0].seatNumber} (${existingMemberSeat[0].seatTitle}).`,
      };
    }

    const seatRows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT status, userId, seatTitle FROM council_chiefs_seats WHERE seatNumber = ? LIMIT 1`,
        seatNumber
      )
      .catch(() => [])) as any[];
    const seatRow = seatRows?.[0];
    if (!seatRow) {
      return { success: false, error: "Council chair not found." };
    }
    if (seatRow.status === "occupied" && seatRow.userId) {
      return {
        success: false,
        error: `Chair ${seatNumber} is already occupied. Please select an open chair.`,
      };
    }

    const existingInterestRows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT id, status FROM council_chiefs_interests WHERE userId = ? AND seatNumber = ? LIMIT 1`,
        user.id,
        seatNumber
      )
      .catch(() => [])) as any[];
    const existingInterest = existingInterestRows?.[0];

    if (existingInterest?.status === "approved") {
      return {
        success: true,
        alreadyApproved: true,
        message: "Your interest request for this seat is already confirmed by Administration.",
      };
    }

    const dbUser = await prisma.user
      .findUnique({ where: { id: user.id }, select: { id: true, name: true, email: true, referralCode: true } })
      .catch(() => null);
    const membershipCode = resolveMemberCode({
      id: user.id,
      referralCode: dbUser?.referralCode || (user as any).referralCode,
    });
    const memberName = (dbUser?.name || user.name || "Member").trim();
    const memberEmail = (dbUser?.email || user.email || "").trim().toLowerCase();
    const cleanPledge = input.pledgeStatement
      ? String(input.pledgeStatement).trim().slice(0, 400)
      : null;
    const cleanMotivation = input.motivationNote
      ? String(input.motivationNote).trim().slice(0, 600)
      : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO council_chiefs_interests (
        seatNumber, userId, memberName, memberEmail, membershipCode,
        pledgeStatement, motivationNote, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
      ON DUPLICATE KEY UPDATE
        memberName = VALUES(memberName),
        memberEmail = VALUES(memberEmail),
        membershipCode = VALUES(membershipCode),
        pledgeStatement = VALUES(pledgeStatement),
        motivationNote = VALUES(motivationNote),
        status = 'pending',
        adminNotes = NULL,
        reviewedBy = NULL,
        reviewedByName = NULL,
        reviewedAt = NULL`,
      seatNumber,
      user.id,
      memberName,
      memberEmail || null,
      membershipCode,
      cleanPledge,
      cleanMotivation
    );

    await prisma.notification
      .create({
        data: {
          userId: user.id,
          title: `Council Seat Interest Submitted · Chair ${seatNumber}`,
          body: `Your interest request for ${seatRow.seatTitle} (${membershipCode}) has been received. Administration will review your application and disclose seat endowment details once confirmed.`,
        },
      })
      .catch(() => {});

    try {
      revalidatePath("/workspace");
      revalidatePath("/admin");
    } catch {}

    return {
      success: true,
      message: `Interest request for Chair ${seatNumber} submitted! You will be notified once an Administrator confirms your request.`,
    };
  } catch (err: any) {
    console.error("[Chiefs] Submit interest error:", err);
    return {
      success: false,
      error: err?.message || "Failed to submit seat interest request.",
    };
  }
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
        error: "Please sign in to your member account before completing a Council seat endowment.",
      };
    }

    if (!checkIsAdminOrPro(user)) {
      return {
        success: false,
        error: "Council of 12 Chiefs is restricted to Admin and Pro members.",
      };
    }

    const seatNumber = Number(input.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 12) {
      return {
        success: false,
        error: "Please select a valid Council seat between Chair 1 and Chair 12.",
      };
    }

    // Strict Gate: Seat endowment checkout & amount are ONLY unlocked after admin confirms the user's interest request
    const approvedInterestRows = (await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT * FROM council_chiefs_interests
         WHERE userId = ? AND seatNumber = ? AND status = 'approved'
         LIMIT 1`,
        user.id,
        seatNumber
      )
      .catch(() => [])) as any[];
    const approvedInterest = approvedInterestRows?.[0];
    if (!approvedInterest) {
      return {
        success: false,
        error:
          "Your interest request for this Council chair must be confirmed by an Administrator before the seat endowment and Paystack checkout are unlocked.",
      };
    }

    const userEmail = (user.email || "").trim().toLowerCase();
    if (!userEmail || !userEmail.includes("@")) {
      return {
        success: false,
        error: "A valid email address on your account is required for Paystack settlement.",
      };
    }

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
        error: `Chair ${seatNumber} currently has an active reservation checkout in progress. Please try again shortly.`,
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
      : approvedInterest.pledgeStatement || null;

    const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const reference = `rox_chief_${seatNumber}_${user.id}_${Date.now()}_${suffix}`;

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
        error: body?.message || "Paystack could not initialize the Council seat endowment checkout.",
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
    revalidatePath("/admin");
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

// ==================== ADMIN MANAGEMENT ACTIONS ====================

export async function adminGetChiefsManagementAction(clientToken?: string) {
  await ensureChiefsSchema();
  await releaseExpiredPendingHolds();
  const user = await getCurrentUser(clientToken);
  if (!user || !checkIsAdmin(user)) {
    return { success: false, error: "Unauthorized: Administrator permissions required." };
  }

  const fxRate = getUsdToNgnRate();
  const donationNgn = Math.round(CHIEFS_DONATION_USD * fxRate);

  const [seatRows, interestRows] = await Promise.all([
    prisma
      .$queryRawUnsafe<any[]>(
        `SELECT s.*, u.referralCode AS userReferralCode
         FROM council_chiefs_seats s
         LEFT JOIN users u ON u.id = s.userId
         ORDER BY s.seatNumber ASC`
      )
      .catch(() => []),
    prisma
      .$queryRawUnsafe<any[]>(
        `SELECT i.*, u.membershipTier AS userTier
         FROM council_chiefs_interests i
         LEFT JOIN users u ON u.id = i.userId
         ORDER BY CASE i.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, i.createdAt DESC`
      )
      .catch(() => []),
  ]);

  const seats = TWELVE_CHIEF_SEATS.map((def) => {
    const row = (seatRows as any[]).find((r) => Number(r.seatNumber) === def.seatNumber);
    const isOccupied =
      String(row?.status || "").toLowerCase() === "occupied" &&
      (Boolean(row?.userId) || Boolean(row?.memberEmail));
    const uid = row?.userId ? Number(row.userId) : null;
    return {
      seatNumber: def.seatNumber,
      seatTitle: String(row?.seatTitle || def.seatTitle),
      governancePortfolio: String(row?.governancePortfolio || def.governancePortfolio),
      status: isOccupied ? "occupied" : row?.status === "pending" ? "pending" : "vacant",
      userId: uid,
      memberName: isOccupied ? row?.memberName || "Honored Chief" : null,
      memberEmail: isOccupied ? row?.memberEmail || null : null,
      membershipCode: isOccupied
        ? row?.membershipCode || resolveMemberCode({ id: uid, referralCode: row?.userReferralCode })
        : null,
      donationUsd: Number(row?.donationUsd || CHIEFS_DONATION_USD),
      donationNgn: Number(row?.donationNgn || donationNgn),
      securedAt: isOccupied && row?.securedAt ? new Date(row.securedAt).toISOString() : null,
    };
  });

  const interests = (interestRows as any[]).map((r) => ({
    id: Number(r.id),
    seatNumber: Number(r.seatNumber),
    seatTitle:
      TWELVE_CHIEF_SEATS.find((s) => s.seatNumber === Number(r.seatNumber))?.seatTitle ||
      `Chair ${r.seatNumber}`,
    userId: Number(r.userId),
    memberName: String(r.memberName || "Member"),
    memberEmail: String(r.memberEmail || ""),
    membershipCode: String(r.membershipCode || resolveMemberCode({ id: r.userId })),
    userTier: String(r.userTier || "free"),
    pledgeStatement: r.pledgeStatement || null,
    motivationNote: r.motivationNote || null,
    status: String(r.status || "pending") as "pending" | "approved" | "rejected",
    adminNotes: r.adminNotes || null,
    reviewedByName: r.reviewedByName || null,
    reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
  }));

  return {
    success: true,
    seats,
    interests,
    config: {
      donationUsd: CHIEFS_DONATION_USD,
      donationNgn,
      fxRate,
    },
  };
}

export async function adminReviewChiefInterestAction(input: {
  interestId: number;
  decision: "approved" | "rejected";
  adminNotes?: string;
  clientToken?: string;
}) {
  await ensureChiefsSchema();
  const admin = await getCurrentUser(input.clientToken);
  if (!admin || !checkIsAdmin(admin)) {
    return { success: false, error: "Unauthorized: Administrator permissions required." };
  }

  const interestId = Number(input.interestId);
  const rows = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT * FROM council_chiefs_interests WHERE id = ? LIMIT 1`,
      interestId
    )
    .catch(() => [])) as any[];
  const interest = rows?.[0];
  if (!interest) {
    return { success: false, error: "Interest request not found." };
  }

  const cleanNotes = input.adminNotes ? String(input.adminNotes).trim().slice(0, 500) : null;
  const now = new Date();
  await prisma.$executeRawUnsafe(
    `UPDATE council_chiefs_interests
     SET status = ?, adminNotes = ?, reviewedBy = ?, reviewedByName = ?, reviewedAt = ?
     WHERE id = ?`,
    input.decision,
    cleanNotes,
    admin.id,
    admin.name || admin.email || "Administrator",
    now,
    interestId
  );

  const seatDef = TWELVE_CHIEF_SEATS.find((s) => s.seatNumber === Number(interest.seatNumber));
  const fxRate = getUsdToNgnRate();
  const donationNgn = Math.round(CHIEFS_DONATION_USD * fxRate);

  if (input.decision === "approved") {
    await prisma.notification
      .create({
        data: {
          userId: Number(interest.userId),
          title: `Council Seat Interest Confirmed · Chair ${interest.seatNumber}`,
          body: `Congratulations! Ecosystem Administration has confirmed your interest in ${seatDef?.seatTitle || `Chair ${interest.seatNumber}`}. The required seat endowment of ${formatUsd(CHIEFS_DONATION_USD)} USD (${formatNairaWhole(donationNgn)}) and your Paystack checkout are now unlocked on the Council of 12 Chiefs page.`,
        },
      })
      .catch(() => {});
  } else {
    await prisma.notification
      .create({
        data: {
          userId: Number(interest.userId),
          title: `Council Seat Interest Update · Chair ${interest.seatNumber}`,
          body: `Your request for ${seatDef?.seatTitle || `Chair ${interest.seatNumber}`} was declined at this time.${cleanNotes ? ` Note: ${cleanNotes}` : ""}`,
        },
      })
      .catch(() => {});
  }

  try {
    revalidatePath("/workspace");
    revalidatePath("/admin");
  } catch {}

  return {
    success: true,
    message:
      input.decision === "approved"
        ? `Confirmed interest for ${interest.memberName} (${interest.membershipCode}) on Chair ${interest.seatNumber}. Endowment amount is now revealed to this user.`
        : `Declined interest request from ${interest.memberName} for Chair ${interest.seatNumber}.`,
  };
}

export async function adminAssignChiefSeatAction(input: {
  seatNumber: number;
  memberEmail: string;
  pledgeStatement?: string;
  clientToken?: string;
}) {
  await ensureChiefsSchema();
  const admin = await getCurrentUser(input.clientToken);
  if (!admin || !checkIsAdmin(admin)) {
    return { success: false, error: "Unauthorized: Administrator permissions required." };
  }

  const seatNumber = Number(input.seatNumber);
  if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 12) {
    return { success: false, error: "Please select a valid chair between Chair 01 and Chair 12." };
  }

  const email = String(input.memberEmail || "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { success: false, error: "Please enter a valid member email address." };
  }

  const matchedUsers = (await prisma
    .$queryRawUnsafe<any[]>(
      `SELECT id, name, email, referralCode FROM users WHERE LOWER(email) = ? LIMIT 1`,
      email
    )
    .catch(() => [])) as any[];
  const targetUser = matchedUsers?.[0];
  const membershipCode = targetUser
    ? resolveMemberCode({ id: Number(targetUser.id), referralCode: targetUser.referralCode })
    : `ROX-10${String(seatNumber).padStart(2, "0")}`;
  const memberName = (targetUser?.name || email.split("@")[0]).trim();
  const cleanPledge = input.pledgeStatement
    ? String(input.pledgeStatement).trim().slice(0, 400)
    : null;

  await prisma.$executeRawUnsafe(
    `UPDATE council_chiefs_seats
     SET status = 'occupied',
         userId = ?,
         memberName = ?,
         memberEmail = ?,
         membershipCode = ?,
         paymentReference = ?,
         pledgeStatement = COALESCE(?, pledgeStatement),
         securedAt = NOW(),
         pendingUserId = NULL,
         pendingReference = NULL,
         pendingStartedAt = NULL
     WHERE seatNumber = ?`,
    targetUser?.id ? Number(targetUser.id) : null,
    memberName,
    email,
    membershipCode,
    `admin_assign_seat${seatNumber}_${Date.now()}`,
    cleanPledge,
    seatNumber
  );

  if (targetUser?.id) {
    await prisma
      .$executeRawUnsafe(
        `UPDATE users SET referralCode = ? WHERE id = ? AND (referralCode IS NULL OR referralCode = '' OR referralCode = 'ROX-MEMBERSHIP')`,
        membershipCode,
        Number(targetUser.id)
      )
      .catch(() => {});

    const seatDef = TWELVE_CHIEF_SEATS.find((s) => s.seatNumber === seatNumber);
    await prisma.notification
      .create({
        data: {
          userId: Number(targetUser.id),
          title: `Council Chair ${seatNumber} Assigned`,
          body: `You have been seated as Chief on ${seatDef?.seatTitle || `Chair ${seatNumber}`} with Membership Code ${membershipCode}.`,
        },
      })
      .catch(() => {});
  }

  try {
    revalidatePath("/workspace");
    revalidatePath("/admin");
  } catch {}

  return {
    success: true,
    message: `Chair ${String(seatNumber).padStart(2, "0")} assigned to ${memberName} (${email}) with code ${membershipCode}.`,
  };
}
