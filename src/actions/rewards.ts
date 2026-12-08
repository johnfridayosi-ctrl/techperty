"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireUser, requireAdmin } from "@/lib/session";
import {
  REWARD_CAP,
  MAX_GRAND_CHAMPIONS_PER_YEAR,
  COMMISSION_RATE,
  COMMISSION_MONTHS_DURATION,
  DAILY_LOGIN_POINTS,
  REFERRAL_BONUS_POINTS,
} from "@shared/rewards";
import { revalidatePath } from "next/cache";
import { formatUserReferralCode } from "@/lib/referral";
import { ensureDatabaseSchema } from "@/lib/db-sync";
import { recordLedgerTransaction } from "@/lib/financial-ledger";

export async function getCurrentProgrammeYear(): Promise<number> {
  return new Date().getFullYear();
}

/**
 * Ensures user has an initialized PointsAccount & Wallet (fail-safe)
 */
export async function ensureUserLoyaltyAccount(userId: number) {
  const currentYear = await getCurrentProgrammeYear();

  const fallbackAccount = {
    id: 0,
    userId,
    balance: 25,
    lifetimeEarned: 25,
    annualPoints: 25,
    programmeYear: currentYear,
    isGrandChampion: false,
    grandChampionRank: null,
    lastDailyClaimAt: null as Date | null,
    updatedAt: new Date(),
  };

  const fallbackWallet = {
    id: 0,
    userId,
    commissionBalance: 0,
    totalCommissionEarned: 0,
    totalWithdrawn: 0,
    pendingWithdrawal: 0,
    bankName: null as string | null,
    accountNumber: null as string | null,
    accountName: null as string | null,
    updatedAt: new Date(),
  };

  try {
    await ensureDatabaseSchema();

    let [pointsAccount, wallet] = await Promise.all([
      prisma.pointsAccount.findUnique({ where: { userId } }).catch((err) => {
        console.warn("[Rewards] pointsAccount table lookup skipped:", err?.message || err);
        return null;
      }),
      prisma.wallet.findUnique({ where: { userId } }).catch((err) => {
        console.warn("[Rewards] wallet table lookup skipped:", err?.message || err);
        return null;
      }),
    ]);

    if (!pointsAccount) {
      try {
        pointsAccount = await prisma.pointsAccount.create({
          data: {
            userId,
            balance: 25,
            lifetimeEarned: 25,
            annualPoints: 25,
            programmeYear: currentYear,
          },
        });
        await prisma.pointsLedger.create({
          data: {
            userId,
            amount: 25,
            reason: "Welcome registration bonus",
            sourceKey: `welcome:${userId}`,
          },
        }).catch(() => null);
      } catch (err) {
        console.warn("[Rewards] Could not create pointsAccount:", err);
      }
    } else if (pointsAccount.programmeYear !== currentYear) {
      // New programme year roll-over: reset annual points while preserving wallet balance
      try {
        pointsAccount = await prisma.pointsAccount.update({
          where: { userId },
          data: {
            annualPoints: 0,
            isGrandChampion: false,
            grandChampionRank: null,
            programmeYear: currentYear,
          },
        });
      } catch (err) {
        console.warn("[Rewards] Could not update pointsAccount rollover:", err);
      }
    }

    // Always reconcile with audited pointsLedger (including all daily streaks & bonuses)
    // and users.points column so every individual account's points balance reflects 100% of earned streaks & activities
    try {
      const [ledgerEntries, userRowRes] = await Promise.all([
        prisma.pointsLedger.findMany({
          where: { userId },
          select: { amount: true, sourceKey: true, reason: true },
        }),
        prisma
          .$queryRawUnsafe<any[]>("SELECT points FROM users WHERE id = ? LIMIT 1", userId)
          .catch(() => []),
      ]);

      let netLedger = 0;
      let streakSum = 0;
      for (const entry of ledgerEntries) {
        const amt = Number(entry.amount ?? 0);
        netLedger += amt;
        if (amt > 0) {
          const key = (entry.sourceKey || "").toLowerCase();
          const reason = (entry.reason || "").toLowerCase();
          if (
            key.startsWith("daily-checkin:") ||
            key.startsWith("daily-login:") ||
            key.startsWith("streak-bonus:") ||
            reason.includes("streak") ||
            reason.includes("daily login") ||
            reason.includes("daily check-in")
          ) {
            streakSum += amt;
          }
        }
      }

      const userTablePoints = Number(userRowRes?.[0]?.points ?? 0);
      if (pointsAccount) {
        const curBalance = Number(pointsAccount.balance ?? 0);
        const resolvedBalance = Math.max(0, curBalance, netLedger, streakSum, userTablePoints);
        const resolvedLifetime = Math.max(Number(pointsAccount.lifetimeEarned ?? 0), resolvedBalance);
        const resolvedAnnual = Math.min(
          REWARD_CAP,
          Math.max(Number(pointsAccount.annualPoints ?? 0), resolvedBalance)
        );

        if (
          resolvedBalance !== curBalance ||
          resolvedLifetime !== Number(pointsAccount.lifetimeEarned ?? 0) ||
          resolvedAnnual !== Number(pointsAccount.annualPoints ?? 0)
        ) {
          pointsAccount = await prisma.pointsAccount.update({
            where: { userId },
            data: {
              balance: resolvedBalance,
              lifetimeEarned: resolvedLifetime,
              annualPoints: resolvedAnnual,
            },
          }).catch(() => pointsAccount);
        }

        if (userTablePoints !== resolvedBalance) {
          await prisma
            .$executeRawUnsafe("UPDATE users SET points = ? WHERE id = ?", resolvedBalance, userId)
            .catch(() => {});
        }
      } else {
        const resolvedMissing = Math.max(fallbackAccount.balance, netLedger, streakSum, userTablePoints);
        fallbackAccount.balance = resolvedMissing;
        fallbackAccount.lifetimeEarned = resolvedMissing;
        fallbackAccount.annualPoints = Math.min(REWARD_CAP, resolvedMissing);
      }
    } catch (e) {
      console.warn("[Rewards] pointsLedger reconciliation notice:", e);
    }

    if (!wallet) {
      try {
        wallet = await prisma.wallet.create({
          data: {
            userId,
            commissionBalance: 0,
            totalCommissionEarned: 0,
            totalWithdrawn: 0,
            pendingWithdrawal: 0,
          },
        });
      } catch (err) {
        console.warn("[Rewards] Could not create wallet:", err);
      }
    }

    return {
      pointsAccount: pointsAccount || fallbackAccount,
      wallet: wallet || fallbackWallet,
    };
  } catch (err) {
    console.warn("[Rewards] ensureUserLoyaltyAccount non-critical error:", err);
    return { pointsAccount: fallbackAccount, wallet: fallbackWallet };
  }
}

/**
 * Core points awarding engine with strict 3,000 annual ceiling
 * and strict 3 Grand Champions limit per programme year.
 */
export async function awardPointsWithGrandChampionCheck(
  userId: number,
  amount: number,
  reason: string,
  sourceKey: string
): Promise<{
  awarded: number;
  newAnnual: number;
  isGrandChampion: boolean;
  grandChampionRank: number | null;
  message?: string;
}> {
  if (amount <= 0) {
    return { awarded: 0, newAnnual: 0, isGrandChampion: false, grandChampionRank: null };
  }

  // Idempotency check: don't double award for same sourceKey
  const existingLedger = await prisma.pointsLedger.findUnique({
    where: { sourceKey },
  });
  if (existingLedger) {
    const account = await prisma.pointsAccount.findUnique({ where: { userId } });
    return {
      awarded: 0,
      newAnnual: account?.annualPoints ?? 0,
      isGrandChampion: account?.isGrandChampion ?? false,
      grandChampionRank: account?.grandChampionRank ?? null,
      message: "Already awarded",
    };
  }

  const { pointsAccount } = await ensureUserLoyaltyAccount(userId);
  const programmeYear = pointsAccount.programmeYear;
  const currentAnnual = pointsAccount.annualPoints;
  const projectedAnnual = currentAnnual + amount;

  // Check if projected exceeds or reaches 3000
  if (projectedAnnual >= REWARD_CAP) {
    // 1. Check if user is ALREADY one of the Grand Champions for this year
    const userChampionRecord = await prisma.grandChampion.findUnique({
      where: {
        programmeYear_userId: {
          programmeYear,
          userId,
        },
      },
    });

    if (userChampionRecord) {
      // Already a champion, cap strictly at 3000
      const actualAward = Math.max(0, REWARD_CAP - currentAnnual);
      if (actualAward > 0) {
        await prisma.$transaction([
          prisma.pointsAccount.upsert({
            where: { userId },
            create: {
              userId,
              balance: actualAward,
              lifetimeEarned: actualAward,
              annualPoints: REWARD_CAP,
              programmeYear,
              isGrandChampion: true,
              grandChampionRank: userChampionRecord.rank,
              lastDailyClaimAt: new Date(),
            },
            update: {
              balance: { increment: actualAward },
              lifetimeEarned: { increment: actualAward },
              annualPoints: REWARD_CAP,
              isGrandChampion: true,
              grandChampionRank: userChampionRecord.rank,
              lastDailyClaimAt: new Date(),
            },
          }),
          prisma.pointsLedger.create({
            data: {
              userId,
              amount: actualAward,
              reason: `${reason} (Grand Champion #${userChampionRecord.rank})`,
              sourceKey,
            },
          }),
        ]);
        try {
          await recordLedgerTransaction({
            userId,
            balanceType: "loyalty_points",
            entryType: "credit",
            amount: actualAward,
            category: "loyalty_points_earned",
            description: `${reason} (Grand Champion #${userChampionRecord.rank})`,
            sourceKey,
          });
        } catch (e) {}
      }
      return {
        awarded: actualAward,
        newAnnual: REWARD_CAP,
        isGrandChampion: true,
        grandChampionRank: userChampionRecord.rank,
      };
    }

    // 2. Count existing Grand Champions for this programme year
    const existingChampionsCount = await prisma.grandChampion.count({
      where: { programmeYear },
    });

    if (existingChampionsCount < MAX_GRAND_CHAMPIONS_PER_YEAR) {
      // Slot available! Crown this member as Grand Champion (rank: 1, 2, or 3)
      const rank = existingChampionsCount + 1;
      const actualAward = Math.max(0, REWARD_CAP - currentAnnual);

      await prisma.$transaction([
        prisma.grandChampion.create({
          data: {
            programmeYear,
            rank,
            userId,
            pointsLocked: REWARD_CAP,
            rewardTitle: `Grand Champion ${programmeYear} - Rank #${rank}`,
          },
        }),
        prisma.pointsAccount.upsert({
          where: { userId },
          create: {
            userId,
            balance: actualAward,
            lifetimeEarned: actualAward,
            annualPoints: REWARD_CAP,
            programmeYear,
            isGrandChampion: true,
            grandChampionRank: rank,
            lastDailyClaimAt: new Date(),
          },
          update: {
            balance: { increment: actualAward },
            lifetimeEarned: { increment: actualAward },
            annualPoints: REWARD_CAP,
            isGrandChampion: true,
            grandChampionRank: rank,
            lastDailyClaimAt: new Date(),
          },
        }),
        prisma.pointsLedger.create({
          data: {
            userId,
            amount: actualAward,
            reason: `${reason} [CROWNED GRAND CHAMPION RANK #${rank}]`,
            sourceKey,
          },
        }),
        prisma.notification.create({
          data: {
            userId,
            title: `🏆 GRAND CHAMPION CROWNED! (Rank #${rank})`,
            body: `Congratulations! You have reached 3,000 points and claimed Grand Champion Position #${rank} for ${programmeYear}! Your position in the Hall of Fame is permanently locked.`,
          },
        }),
        prisma.auditLog.create({
          data: {
            actorId: userId,
            action: "GRAND_CHAMPION_CROWNED",
            entityType: "points_account",
            entityId: String(userId),
            metadata: JSON.stringify({ programmeYear, rank, points: REWARD_CAP }),
          },
        }),
      ]);

      if (actualAward > 0) {
        try {
          await recordLedgerTransaction({
            userId,
            balanceType: "loyalty_points",
            entryType: "credit",
            amount: actualAward,
            category: "loyalty_points_earned",
            description: `${reason} [CROWNED GRAND CHAMPION RANK #${rank}]`,
            sourceKey,
          });
        } catch (e) {}
      }

      return {
        awarded: actualAward,
        newAnnual: REWARD_CAP,
        isGrandChampion: true,
        grandChampionRank: rank,
        message: `Congratulations! You are Grand Champion #${rank} for ${programmeYear}!`,
      };
    } else {
      // 3. All 3 Grand Champion positions are already claimed!
      // Cap this user strictly at 2,999 points.
      const ceilingCap = REWARD_CAP - 1; // 2,999
      const actualAward = Math.max(0, ceilingCap - currentAnnual);

      if (actualAward > 0) {
        await prisma.$transaction([
          prisma.pointsAccount.upsert({
            where: { userId },
            create: {
              userId,
              balance: actualAward,
              lifetimeEarned: actualAward,
              annualPoints: ceilingCap,
              programmeYear,
              lastDailyClaimAt: new Date(),
            },
            update: {
              balance: { increment: actualAward },
              lifetimeEarned: { increment: actualAward },
              annualPoints: ceilingCap,
              lastDailyClaimAt: new Date(),
            },
          }),
          prisma.pointsLedger.create({
            data: {
              userId,
              amount: actualAward,
              reason: `${reason} (Capped at 2,999 - Grand Champion slots filled)`,
              sourceKey,
            },
          }),
          prisma.notification.create({
            data: {
              userId,
              title: "Points Ceiling Reached (2,999 pts)",
              body: `You have reached the maximum 2,999 points. All 3 Grand Champion slots for ${programmeYear} have been claimed. Excellent performance!`,
            },
          }),
        ]);

        try {
          await recordLedgerTransaction({
            userId,
            balanceType: "loyalty_points",
            entryType: "credit",
            amount: actualAward,
            category: "loyalty_points_earned",
            description: `${reason} (Capped at 2,999 - Grand Champion slots filled)`,
            sourceKey,
          });
        } catch (e) {}
      }

      return {
        awarded: actualAward,
        newAnnual: ceilingCap,
        isGrandChampion: false,
        grandChampionRank: null,
        message: "Maximum annual ceiling reached (2,999 points).",
      };
    }
  }

  // Projected annual is below 3,000: award full amount
  await prisma.$transaction([
    prisma.pointsAccount.upsert({
      where: { userId },
      create: {
        userId,
        balance: amount,
        lifetimeEarned: amount,
        annualPoints: projectedAnnual,
        programmeYear,
        lastDailyClaimAt: new Date(),
      },
      update: {
        balance: { increment: amount },
        lifetimeEarned: { increment: amount },
        annualPoints: projectedAnnual,
        lastDailyClaimAt: new Date(),
      },
    }),
    prisma.pointsLedger.create({
      data: {
        userId,
        amount,
        reason,
        sourceKey,
      },
    }),
  ]);

  // Synchronize with immutable Financial Ledger (loyalty_points balance) & users.points
  try {
    await Promise.all([
      recordLedgerTransaction({
        userId,
        balanceType: "loyalty_points",
        entryType: "credit",
        amount,
        category: "loyalty_points_earned",
        description: reason,
        sourceKey,
      }).catch(() => {}),
      prisma
        .$executeRawUnsafe(
          "UPDATE users SET points = (SELECT COALESCE(balance, 0) FROM points_accounts WHERE userId = ? LIMIT 1) WHERE id = ?",
          userId,
          userId
        )
        .catch(() => {}),
    ]);
  } catch (e) {}

  return {
    awarded: amount,
    newAnnual: projectedAnnual,
    isGrandChampion: false,
    grandChampionRank: null,
  };
}

/**
 * Daily login claim action (+5 points per day)
 */
export async function claimDailyLoginAction(clientToken?: string) {
  let user = clientToken ? await getCurrentUser(clientToken) : null;
  if (!user) user = await getCurrentUser();
  if (!user) {
    try {
      user = await requireUser();
    } catch {
      throw new Error("Please sign in to claim your daily streak points.");
    }
  }
  if (!user) {
    throw new Error("Please sign in to claim your daily streak points.");
  }

  await ensureDatabaseSchema();
  const { pointsAccount } = await ensureUserLoyaltyAccount(user.id);

  const todayStr = new Date().toISOString().slice(0, 10);
  const sourceKey = `daily-checkin:${user.id}:${todayStr}`;

  // Check if already claimed manual check-in today
  let alreadyClaimed = false;
  try {
    const existingLedger = await prisma.pointsLedger.findUnique({
      where: { sourceKey },
    });
    if (existingLedger) {
      alreadyClaimed = true;
    }
  } catch {}

  if (alreadyClaimed) {
    return {
      success: true,
      alreadyClaimed: true,
      pointsAwarded: 0,
      newAnnual: pointsAccount.annualPoints,
      message: "You have already claimed today's daily 5 points! Next check-in unlocks at midnight.",
    };
  }

  // Update last daily claim timestamp safely in MySQL
  try {
    await prisma.$executeRawUnsafe(
      "UPDATE points_accounts SET lastDailyClaimAt = NOW() WHERE userId = ?",
      user.id
    );
  } catch {}

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    DAILY_LOGIN_POINTS,
    `Daily login check-in (${todayStr})`,
    sourceKey
  );

  try {
    revalidatePath("/workspace");
  } catch {}

  return {
    success: true,
    pointsAwarded: result.awarded || DAILY_LOGIN_POINTS,
    newAnnual: result.newAnnual,
    isGrandChampion: result.isGrandChampion,
    grandChampionRank: result.grandChampionRank,
    message: `+${result.awarded || DAILY_LOGIN_POINTS} points earned for daily check-in!`,
  };
}

/**
 * Process referral commission (1.80% monthly for 12 months)
 * Called whenever a subscription payment is successfully verified.
 */
export async function processReferralCommission(paymentId: number) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          referredById: true,
        },
      },
      subscription: {
        include: { plan: true },
      },
    },
  });

  if (!payment || !payment.user || !payment.user.referredById) {
    return { commission: 0, reason: "No referrer" };
  }

  const refereeId = payment.userId;
  const referrerId = payment.user.referredById;

  // Retrieve referral record
  const referral = await prisma.referral.findUnique({
    where: { referredUserId: refereeId },
  });

  if (!referral) {
    return { commission: 0, reason: "Referral record not found" };
  }

  // Check 12-month eligibility window
  const now = new Date();
  if (now > referral.commissionEligibleUntil) {
    return { commission: 0, reason: "12-month commission eligibility period has expired" };
  }

  // Check how many monthly commissions have been paid so far for this referral
  const pastCommissionsCount = await prisma.commissionLedger.count({
    where: {
      recipientId: referrerId,
      sourceUserId: refereeId,
    },
  });

  const monthNumber = pastCommissionsCount + 1;
  if (monthNumber > COMMISSION_MONTHS_DURATION) {
    return { commission: 0, reason: "Maximum 12 months of commission already paid" };
  }

  // Prevent duplicate commission for the exact same payment
  const existingCommission = await prisma.commissionLedger.findFirst({
    where: { paymentId: payment.id },
  });
  if (existingCommission) {
    return { commission: 0, reason: "Commission already processed for this payment" };
  }

  // Calculate 1.80% commission
  const paymentAmount = payment.amount;
  const commissionAmount = Math.round(paymentAmount * COMMISSION_RATE * 100) / 100;

  if (commissionAmount <= 0) {
    return { commission: 0, reason: "Commission amount is 0" };
  }

  const planName = payment.subscription?.plan?.name || "Subscription";
  const commissionRef = `COMM-${payment.id}-${Date.now()}`;

  // Execute in atomic transaction
  await prisma.$transaction(async (tx) => {
    // 1. Create commission ledger entry
    await tx.commissionLedger.create({
      data: {
        recipientId: referrerId,
        sourceUserId: refereeId,
        paymentId: payment.id,
        subscriptionPlan: planName,
        paymentAmount,
        commissionRate: COMMISSION_RATE,
        commissionAmount,
        monthNumber,
        status: "credited",
        reference: commissionRef,
      },
    });

    // 2. Ensure referrer wallet exists and credit commission balance
    await tx.wallet.upsert({
      where: { userId: referrerId },
      update: {
        commissionBalance: { increment: commissionAmount },
        totalCommissionEarned: { increment: commissionAmount },
      },
      create: {
        userId: referrerId,
        commissionBalance: commissionAmount,
        totalCommissionEarned: commissionAmount,
        totalWithdrawn: 0,
        pendingWithdrawal: 0,
      },
    });

    // 3. Update referral record
    await tx.referral.update({
      where: { id: referral.id },
      data: {
        status: "active_subscriber",
        totalCommissionPaid: { increment: commissionAmount },
      },
    });

    // 4. Notify referrer
    await tx.notification.create({
      data: {
        userId: referrerId,
        title: `💵 Commission Earned: ₦${commissionAmount.toLocaleString()}`,
        body: `You received a 1.80% monthly commission (₦${commissionAmount.toFixed(2)}) for Month ${monthNumber}/12 from direct referral ${payment.user.name || payment.user.email} (${planName}).`,
      },
    });

    // 5. Audit log
    await tx.auditLog.create({
      data: {
        actorId: refereeId,
        action: "REFERRAL_COMMISSION_CREDITED",
        entityType: "wallet",
        entityId: String(referrerId),
        metadata: JSON.stringify({
          refereeId,
          paymentId: payment.id,
          paymentAmount,
          commissionAmount,
          monthNumber,
          commissionRef,
        }),
      },
    });
  });

  return {
    success: true,
    commissionAmount,
    monthNumber,
    referrerId,
  };
}

/**
 * Seeds starter tasks if none exist
 */
export async function seedStarterRewardTasks() {
  const count = await prisma.rewardTask.count();
  if (count > 0) return;

  const starterTasks = [
    {
      title: "Daily Login Check-In",
      category: "daily",
      description: "Sign in daily to keep your learning streak active and claim points.",
      pointsAward: DAILY_LOGIN_POINTS,
      isRecurring: true,
      recurrence: "daily",
      requiresProof: false,
    },
    {
      title: "Complete Member Profile",
      category: "milestone",
      description: "Fill in your location, business stage, and tech goals in your profile settings.",
      pointsAward: 35,
      isRecurring: false,
      recurrence: "once",
      requiresProof: false,
    },
    {
      title: "Enroll in Your First Tech Course",
      category: "learning",
      description: "Start any academy course or workshop series from the learning library.",
      pointsAward: 25,
      isRecurring: false,
      recurrence: "once",
      requiresProof: false,
    },
    {
      title: "Start a Discussion in the Community",
      category: "community",
      description: "Share a project question, idea, or industry insight with fellow tech founders.",
      pointsAward: 15,
      isRecurring: false,
      recurrence: "once",
      requiresProof: false,
    },
    {
      title: "Refer a Tech Founder or Developer",
      category: "referral",
      description: "Share your unique referral link. Earn +50 bonus points upon registration plus 1.80% monthly cash commission on their paid subscriptions for 12 months.",
      pointsAward: REFERRAL_BONUS_POINTS,
      isRecurring: true,
      recurrence: "per_referral",
      requiresProof: false,
    },
    {
      title: "Complete Business Readiness Assessment",
      category: "milestone",
      description: "Take the 10-question business diagnostic test to score your startup readiness.",
      pointsAward: 50,
      isRecurring: false,
      recurrence: "once",
      requiresProof: false,
    },
    {
      title: "Follow Rox Technologies on LinkedIn / X",
      category: "social",
      description: "Connect with Rox Technologies official pages to stay updated on tech news and bounties.",
      pointsAward: 20,
      actionUrl: "https://linkedin.com/company/rox-technologies",
      isRecurring: false,
      recurrence: "once",
      requiresProof: false,
    },
  ];

  for (const task of starterTasks) {
    await prisma.rewardTask.create({ data: task });
  }
}

/**
 * Fetch comprehensive rewards & wallet overview for current user
 */
export async function getMemberRewardsOverview(clientToken?: string) {
  let user = clientToken ? await getCurrentUser(clientToken) : null;
  if (!user) user = await getCurrentUser();
  if (!user) return null;
  await ensureDatabaseSchema();
  await seedStarterRewardTasks();
  const currentYear = await getCurrentProgrammeYear();

  // Ensure user has points account & wallet & referral code safely
  const [dbUserRes, loyaltyData] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, email: true, referralCode: true, membershipTier: true },
    }).catch(() => null),
    ensureUserLoyaltyAccount(user.id),
  ]);

  let dbUser = dbUserRes;
  let pointsAccount = loyaltyData.pointsAccount;
  let wallet = loyaltyData.wallet;

  // Ensure user has a unique membership referral code (e.g. ROX-1001)
  if (dbUser && (!dbUser.referralCode || dbUser.referralCode === "ROX-MEMBERSHIP")) {
    const code = formatUserReferralCode(user.id);
    dbUser = await prisma.user.update({
      where: { id: user.id },
      data: { referralCode: code },
      select: { id: true, name: true, email: true, referralCode: true, membershipTier: true },
    }).catch(() => dbUser);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyCheckinKey = `daily-checkin:${user.id}:${todayStr}`;

  // User can claim if they haven't claimed today's daily check-in yet
  let canClaimDailyLogin = true;
  try {
    const existingCheckin = await prisma.pointsLedger.findUnique({
      where: { sourceKey: dailyCheckinKey },
    });
    if (existingCheckin) {
      canClaimDailyLogin = false;
    }
  } catch {}

  // Parallel fetch: Grand Champions, Leaderboard snippet, Referrals, Commissions, Withdrawals, Tasks
  const [
    grandChampions,
    topRankings,
    referrals,
    recentCommissions,
    withdrawals,
    tasks,
    userSubmissions,
    pointsHistory,
    totalReferralsCount,
    latestAssessment,
  ] = await Promise.all([
    prisma.grandChampion.findMany({
      where: { programmeYear: currentYear },
      orderBy: { rank: "asc" },
      include: {
        user: { select: { id: true, name: true, email: true, membershipTier: true } },
      },
    }),
    prisma.pointsAccount.findMany({
      where: { programmeYear: currentYear },
      orderBy: [{ annualPoints: "desc" }, { updatedAt: "asc" }],
      take: 10,
      include: {
        user: { select: { id: true, name: true, email: true, membershipTier: true } },
      },
    }),
    prisma.referral.findMany({
      where: { referrerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        referredUser: {
          select: { id: true, name: true, email: true, membershipTier: true, createdAt: true },
        },
      },
    }),
    prisma.commissionLedger.findMany({
      where: { recipientId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        sourceUser: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.withdrawalRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.rewardTask.findMany({
      where: { active: true },
      orderBy: { id: "asc" },
    }),
    prisma.userTaskSubmission.findMany({
      where: { userId: user.id },
    }),
    prisma.pointsLedger.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.referral.count({
      where: { referrerId: user.id },
    }),
    prisma.businessAssessment.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Compute user's breakdown across all audited ledger entries
  const pointsBreakdown = await getUserPointsBreakdown(user.id, pointsAccount);

  // Compute user's current ranking in programme year
  const higherPointsCount = await prisma.pointsAccount.count({
    where: {
      programmeYear: currentYear,
      annualPoints: { gt: pointsAccount.annualPoints },
    },
  });
  const currentRank = higherPointsCount + 1;

  // Map completed tasks
  const completedTaskIds = new Set(
    userSubmissions
      .filter((s) => s.status === "approved")
      .map((s) => s.taskId)
  );

  // Fetch user's daily check-in history across both daily-checkin and daily-login keys
  const checkins = await prisma.pointsLedger.findMany({
    where: {
      userId: user.id,
      OR: [
        { sourceKey: { startsWith: `daily-checkin:${user.id}:` } },
        { sourceKey: { startsWith: `daily-login:${user.id}:` } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 90,
  });

  const checkinDateSet = new Set(
    checkins.map((c) => c.sourceKey.split(":")[2])
  );

  const now = new Date();
  const formatYmd = (d: Date) => d.toISOString().slice(0, 10);
  const todayDateStr = formatYmd(now);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = formatYmd(yesterday);

  let currentStreak = 0;
  const claimedToday = checkinDateSet.has(todayDateStr);

  let checkDate: Date | null = new Date(now);
  if (!claimedToday) {
    if (checkinDateSet.has(yesterdayStr)) {
      checkDate = yesterday;
    } else {
      checkDate = null;
    }
  }

  if (checkDate) {
    const iterDate = new Date(checkDate);
    while (true) {
      const ymd = formatYmd(iterDate);
      if (checkinDateSet.has(ymd)) {
        currentStreak++;
        iterDate.setDate(iterDate.getDate() - 1);
      } else {
        break;
      }
    }
  }

  // Week history (Monday - Sunday of the current week)
  const currentDayOfWeek = now.getDay();
  const distFromMon = (currentDayOfWeek + 6) % 7;
  const mondayDate = new Date(now);
  mondayDate.setDate(now.getDate() - distFromMon);

  const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weekTracker = daysOfWeek.map((dayName, idx) => {
    const d = new Date(mondayDate);
    d.setDate(mondayDate.getDate() + idx);
    const ymd = formatYmd(d);
    const isToday = ymd === todayDateStr;
    const isPast = d < now && !isToday;
    const isClaimed = checkinDateSet.has(ymd);
    return {
      day: dayName,
      date: ymd,
      dayNumber: d.getDate(),
      isToday,
      isClaimed,
      isPast,
      points: idx === 6 ? 10 : 5,
    };
  });

  return {
    programmeYear: currentYear,
    pointsAccount: {
      balance: pointsAccount.balance,
      annualPoints: pointsAccount.annualPoints,
      annualCeiling: REWARD_CAP,
      lifetimeEarned: pointsAccount.lifetimeEarned,
      isGrandChampion: pointsAccount.isGrandChampion,
      grandChampionRank: pointsAccount.grandChampionRank,
      canClaimDailyLogin,
      currentRank,
      currentStreak,
    },
    streakInfo: {
      currentStreak,
      claimedToday,
      totalCheckins: checkins.length,
      weekTracker,
      canClaimDailyLogin,
    },
    wallet: {
      commissionBalance: wallet.commissionBalance,
      totalCommissionEarned: wallet.totalCommissionEarned,
      pendingWithdrawal: wallet.pendingWithdrawal,
      totalWithdrawn: wallet.totalWithdrawn,
      bankName: wallet.bankName,
      accountNumber: wallet.accountNumber,
      accountName: wallet.accountName,
    },
    referralInfo: {
      referralCode: dbUser?.referralCode || "",
      commissionRatePercent: COMMISSION_RATE * 100, // 1.80%
      commissionDurationMonths: COMMISSION_MONTHS_DURATION,
      totalReferrals: totalReferralsCount,
      referralsList: referrals.map((r) => ({
        id: r.id,
        user: r.referredUser,
        status: r.status,
        commissionEligibleUntil: r.commissionEligibleUntil,
        totalCommissionPaid: r.totalCommissionPaid,
        createdAt: r.createdAt,
      })),
    },
    grandChampions: grandChampions.map((c) => ({
      rank: c.rank,
      user: c.user,
      pointsLocked: c.pointsLocked,
      rewardTitle: c.rewardTitle,
      achievedAt: c.achievedAt,
    })),
    grandChampionsSlotsRemaining: Math.max(0, MAX_GRAND_CHAMPIONS_PER_YEAR - grandChampions.length),
    topRankings: topRankings.map((t, idx) => ({
      rank: idx + 1,
      user: t.user,
      annualPoints: t.annualPoints,
      isGrandChampion: t.isGrandChampion,
      grandChampionRank: t.grandChampionRank,
    })),
    tasks: tasks.map((t) => ({
      ...t,
      isCompleted: completedTaskIds.has(t.id),
    })),
    recentCommissions: recentCommissions.map((c) => ({
      id: c.id,
      amount: c.commissionAmount,
      sourceUser: c.sourceUser,
      plan: c.subscriptionPlan,
      monthNumber: c.monthNumber,
      reference: c.reference,
      createdAt: c.createdAt,
    })),
    withdrawals,
    pointsHistory,
    pointsBreakdown,
    latestAssessment,
  };
}

/**
 * Save bank account details for withdrawal payouts
 */
export async function saveBankDetailsAction(data: {
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  const user = await requireUser();
  const bankName = data.bankName.trim();
  const accountNumber = data.accountNumber.trim();
  const accountName = data.accountName.trim();

  if (!bankName || !accountNumber || !accountName) {
    throw new Error("Bank name, account number, and account holder name are all required.");
  }
  if (!/^\d{10}$/.test(accountNumber)) {
    throw new Error("Nigerian bank account number must be exactly 10 digits.");
  }

  await prisma.wallet.upsert({
    where: { userId: user.id },
    update: { bankName, accountNumber, accountName },
    create: {
      userId: user.id,
      bankName,
      accountNumber,
      accountName,
    },
  });

  revalidatePath("/workspace");
  return { success: true, message: "Bank details saved securely." };
}

/**
 * Member requests cash withdrawal from commission balance
 */
export async function requestWithdrawalAction(amount: number) {
  const user = await requireUser();
  const { wallet } = await ensureUserLoyaltyAccount(user.id);

  if (amount <= 0) {
    throw new Error("Withdrawal amount must be greater than zero.");
  }

  if (wallet.commissionBalance < amount) {
    throw new Error(
      `Insufficient available commission balance. Available: ₦${wallet.commissionBalance.toLocaleString()}, Requested: ₦${amount.toLocaleString()}`
    );
  }

  if (!wallet.bankName || !wallet.accountNumber || !wallet.accountName) {
    throw new Error("Please save your bank account details before requesting a withdrawal.");
  }

  const reference = `WTH-${user.id}-${Date.now()}`;

  await prisma.$transaction(async (tx) => {
    // Deduct from available balance, add to pending withdrawal
    await tx.wallet.update({
      where: { userId: user.id },
      data: {
        commissionBalance: { decrement: amount },
        pendingWithdrawal: { increment: amount },
      },
    });

    // Create withdrawal record
    await tx.withdrawalRequest.create({
      data: {
        userId: user.id,
        amount,
        bankName: wallet.bankName!,
        accountNumber: wallet.accountNumber!,
        accountName: wallet.accountName!,
        status: "pending",
        reference,
      },
    });

    // Notification
    await tx.notification.create({
      data: {
        userId: user.id,
        title: "Withdrawal Request Submitted",
        body: `Your withdrawal request of ₦${amount.toLocaleString()} to ${wallet.bankName} (${wallet.accountNumber}) has been submitted for processing.`,
      },
    });

    // Audit log
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "WITHDRAWAL_REQUESTED",
        entityType: "wallet",
        entityId: String(user.id),
        metadata: JSON.stringify({ amount, reference, bankName: wallet.bankName }),
      },
    });
  });

  revalidatePath("/workspace");
  return {
    success: true,
    message: `Withdrawal request for ₦${amount.toLocaleString()} submitted successfully!`,
  };
}

/**
 * Claim reward task
 */
export async function claimTaskAction(input: {
  taskId: number;
  proofText?: string;
  proofUrl?: string;
}) {
  const user = await requireUser();
  const { taskId, proofText, proofUrl } = input;

  const task = await prisma.rewardTask.findUnique({
    where: { id: taskId },
  });

  if (!task || !task.active) {
    throw new Error("Reward task not found or inactive.");
  }

  // Check if non-recurring task was already completed
  if (!task.isRecurring) {
    const existingSubmission = await prisma.userTaskSubmission.findFirst({
      where: { userId: user.id, taskId, status: { in: ["approved", "pending"] } },
    });
    if (existingSubmission) {
      throw new Error("You have already submitted or completed this task.");
    }
  }

  if (task.requiresProof) {
    if (!proofText && !proofUrl) {
      throw new Error("This activity requires verification details or link proof.");
    }

    await prisma.userTaskSubmission.create({
      data: {
        userId: user.id,
        taskId,
        status: "pending",
        proofText,
        proofUrl,
        pointsAwarded: 0,
      },
    });

    return {
      success: true,
      pendingReview: true,
      message: "Submission received! Points will be awarded upon admin review.",
    };
  }

  // Instant reward task
  const sourceKey = `task:${user.id}:${taskId}:${task.isRecurring ? new Date().toISOString().slice(0, 10) : "once"}`;

  await prisma.userTaskSubmission.create({
    data: {
      userId: user.id,
      taskId,
      status: "approved",
      pointsAwarded: task.pointsAward,
      reviewedAt: new Date(),
    },
  });

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    task.pointsAward,
    `Completed task: ${task.title}`,
    sourceKey
  );

  revalidatePath("/workspace");
  return {
    success: true,
    pointsAwarded: result.awarded,
    newAnnual: result.newAnnual,
    message: `Activity completed! +${result.awarded} points added to your balance.`,
  };
}

/**
 * Leaderboard & Grand Champions Hall of Fame
 */
export async function getLeaderboardAction(year?: number) {
  const programmeYear = year || (await getCurrentProgrammeYear());

  const [grandChampions, leaders, totalParticipants] = await Promise.all([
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
      take: 50,
      include: {
        user: { select: { id: true, name: true, email: true, membershipTier: true } },
      },
    }),
    prisma.pointsAccount.count({
      where: { programmeYear },
    }),
  ]);

  return {
    programmeYear,
    annualCeiling: REWARD_CAP,
    maxGrandChampions: MAX_GRAND_CHAMPIONS_PER_YEAR,
    grandChampions: grandChampions.map((c) => ({
      rank: c.rank,
      user: c.user,
      pointsLocked: c.pointsLocked,
      rewardTitle: c.rewardTitle,
      achievedAt: c.achievedAt,
    })),
    leaderboard: leaders.map((item, index) => ({
      rank: index + 1,
      user: item.user,
      annualPoints: item.annualPoints,
      isGrandChampion: item.isGrandChampion,
      grandChampionRank: item.grandChampionRank,
    })),
    totalParticipants,
  };
}

/**
 * Historical Grand Champions across all programme years
 */
export async function getGrandChampionsHistoryAction() {
  const champions = await prisma.grandChampion.findMany({
    orderBy: [{ programmeYear: "desc" }, { rank: "asc" }],
    include: {
      user: { select: { id: true, name: true, email: true, membershipTier: true } },
    },
  });

  const grouped: Record<number, typeof champions> = {};
  for (const c of champions) {
    if (!grouped[c.programmeYear]) grouped[c.programmeYear] = [];
    grouped[c.programmeYear].push(c);
  }

  return grouped;
}

/**
 * Claim Consecutive Login Streak Bonus:
 * 7 Days: +15 PTS | 14 Days: +30 PTS | 30 Days: +75 PTS
 */
export async function claimStreakBonusAction(milestone: 7 | 14 | 30, clientToken?: string) {
  let user = clientToken ? await getCurrentUser(clientToken) : null;
  if (!user) user = await getCurrentUser();
  if (!user) {
    try {
      user = await requireUser();
    } catch {
      throw new Error("Please sign in to claim your streak milestone bonus.");
    }
  }
  if (!user) {
    throw new Error("Please sign in to claim your streak milestone bonus.");
  }

  const pointsMap = { 7: 15, 14: 30, 30: 75 };
  const pointsAward = pointsMap[milestone];
  if (!pointsAward) throw new Error("Invalid streak milestone");

  // Format weekly/monthly streak bonus idempotency key
  const now = new Date();
  const weekYear = `${now.getFullYear()}-W${Math.ceil((now.getDate() + now.getDay()) / 7)}`;
  const sourceKey = `streak-bonus:${user.id}:${milestone}:${milestone === 30 ? now.getMonth() : weekYear}`;

  let existing = null;
  try {
    existing = await prisma.pointsLedger.findUnique({ where: { sourceKey } });
  } catch {}

  if (existing) {
    return {
      success: true,
      alreadyClaimed: true,
      pointsAwarded: 0,
      message: `You have already claimed your ${milestone}-day streak bonus for this period.`,
    };
  }

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    pointsAward,
    `🔥 ${milestone}-Day Login Streak Bonus`,
    sourceKey
  );

  try {
    revalidatePath("/workspace");
  } catch {}

  return {
    success: true,
    pointsAwarded: result.awarded,
    message: `+${result.awarded} points awarded for your ${milestone}-day streak milestone!`,
  };
}

/**
 * Award Points for Course Completion (+50 PTS)
 */
export async function awardCourseCompletionPointsAction(courseId: number) {
  const user = await requireUser();
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new Error("Course not found");

  const sourceKey = `course-completion:${user.id}:${courseId}`;
  const existing = await prisma.pointsLedger.findUnique({ where: { sourceKey } });
  if (existing) {
    return { success: true, alreadyAwarded: true };
  }

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    50,
    `Completed Academy Course: ${course.title}`,
    sourceKey
  );

  revalidatePath("/workspace");
  return {
    success: true,
    pointsAwarded: result.awarded,
    message: `+${result.awarded} points awarded for completing ${course.title}!`,
  };
}

/**
 * Award Points for Live Class / Event Attendance (+20 PTS)
 */
export async function awardEventAttendancePointsAction(classId: number) {
  const user = await requireUser();
  const cls = await prisma.class.findUnique({ where: { id: classId } });
  if (!cls) throw new Error("Class not found");

  const sourceKey = `event-attendance:${user.id}:${classId}`;
  const existing = await prisma.pointsLedger.findUnique({ where: { sourceKey } });
  if (existing) {
    return { success: true, alreadyAwarded: true };
  }

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    20,
    `Attended Live Masterclass: ${cls.title}`,
    sourceKey
  );

  revalidatePath("/workspace");
  return {
    success: true,
    pointsAwarded: result.awarded,
    message: `+${result.awarded} points awarded for masterclass attendance!`,
  };
}

/**
 * Award Points for Community Contribution (+10 PTS)
 */
export async function awardCommunityContributionPointsAction(postId: number) {
  const user = await requireUser();
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post || post.authorId !== user.id) throw new Error("Post not found or unauthorized");

  const sourceKey = `community-post:${user.id}:${postId}`;
  const existing = await prisma.pointsLedger.findUnique({ where: { sourceKey } });
  if (existing) {
    return { success: true, alreadyAwarded: true };
  }

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    10,
    `Community Contribution: ${post.title.slice(0, 40)}`,
    sourceKey
  );

  revalidatePath("/workspace");
  return {
    success: true,
    pointsAwarded: result.awarded,
    message: `+${result.awarded} points awarded for your community insight!`,
  };
}

/**
 * Award Points for Partner Perk Activity (+25 PTS)
 */
export async function awardPartnerActivityPointsAction(partnerId: string, partnerName: string) {
  const user = await requireUser();
  const sourceKey = `partner-activity:${user.id}:${partnerId}`;
  const existing = await prisma.pointsLedger.findUnique({ where: { sourceKey } });
  if (existing) {
    return { success: true, alreadyAwarded: true };
  }

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    25,
    `Verified Partner Perk Activation: ${partnerName}`,
    sourceKey
  );

  revalidatePath("/workspace");
  return {
    success: true,
    pointsAwarded: result.awarded,
    message: `+${result.awarded} points awarded for activating ${partnerName} perk!`,
  };
}

export interface PointsBreakdown {
  streakPoints: number;
  streakClaimsCount: number;
  missionPoints: number;
  learningPoints: number;
  communityAndBonusPoints: number;
  totalEarned: number;
  totalSpent: number;
}

/**
 * Categorizes all pointsLedger entries for dashboard & wallet reporting.
 */
export async function getUserPointsBreakdown(
  userId: number,
  pointsAccount?: { balance?: number; lifetimeEarned?: number } | null
): Promise<PointsBreakdown> {
  const empty: PointsBreakdown = {
    streakPoints: 0,
    streakClaimsCount: 0,
    missionPoints: 0,
    learningPoints: 0,
    communityAndBonusPoints: Number(pointsAccount?.lifetimeEarned ?? pointsAccount?.balance ?? 0),
    totalEarned: Number(pointsAccount?.lifetimeEarned ?? pointsAccount?.balance ?? 0),
    totalSpent: 0,
  };

  try {
    const entries = await prisma.pointsLedger.findMany({
      where: { userId },
      select: { amount: true, sourceKey: true, reason: true },
    });

    let streakPoints = 0;
    let streakClaimsCount = 0;
    let missionPoints = 0;
    let learningPoints = 0;
    let communityAndBonusPoints = 0;
    let totalEarned = 0;
    let totalSpent = 0;

    for (const entry of entries) {
      const amt = Number(entry.amount ?? 0);
      if (amt < 0) {
        totalSpent += Math.abs(amt);
        continue;
      }
      if (amt === 0) continue;

      totalEarned += amt;
      const key = (entry.sourceKey || "").toLowerCase();
      const reason = (entry.reason || "").toLowerCase();

      if (
        key.startsWith("daily-checkin:") ||
        key.startsWith("daily-login:") ||
        key.startsWith("streak-bonus:") ||
        reason.includes("streak") ||
        reason.includes("daily login") ||
        reason.includes("daily check-in")
      ) {
        streakPoints += amt;
        if (key.startsWith("daily-checkin:") || key.startsWith("daily-login:")) {
          streakClaimsCount += 1;
        }
      } else if (
        key.startsWith("mission:") ||
        key.startsWith("task:") ||
        key.startsWith("task-") ||
        reason.includes("mission")
      ) {
        missionPoints += amt;
      } else if (
        key.startsWith("course") ||
        key.startsWith("lesson") ||
        key.startsWith("academy") ||
        key.startsWith("event-attendance:") ||
        key.startsWith("assessment") ||
        reason.includes("course") ||
        reason.includes("masterclass") ||
        reason.includes("assessment")
      ) {
        learningPoints += amt;
      } else {
        communityAndBonusPoints += amt;
      }
    }

    const accountLifetime = Number(pointsAccount?.lifetimeEarned ?? pointsAccount?.balance ?? 0);
    if (accountLifetime > totalEarned) {
      communityAndBonusPoints += accountLifetime - totalEarned;
      totalEarned = accountLifetime;
    }

    return {
      streakPoints,
      streakClaimsCount,
      missionPoints,
      learningPoints,
      communityAndBonusPoints,
      totalEarned,
      totalSpent,
    };
  } catch {
    return empty;
  }
}

const MISSION_REWARDS_CATALOG: Record<
  string,
  { title: string; points: number; cadence: "daily" | "weekly" | "once" }
> = {
  m_daily_login: { title: "Daily Ecosystem Check-in", points: 5, cadence: "daily" },
  m_daily_insight: { title: "Review Daily Technology Insight", points: 5, cadence: "daily" },
  m_weekly_diagnostic: { title: "Business Readiness Diagnostic Review", points: 25, cadence: "weekly" },
  m_weekly_class: { title: "Attend or Watch a Masterclass Session", points: 20, cadence: "weekly" },
  m_community_comment: { title: "Contribute One Meaningful Discussion Reply", points: 15, cadence: "weekly" },
  m_community_intro: { title: "Introduce Yourself & Share Your Specialization", points: 15, cadence: "once" },
  m_learning_module: { title: "Complete One Practical AI Course Module", points: 30, cadence: "once" },
  m_referral_share: { title: "Share Your Techperty Identity Passport", points: 15, cadence: "weekly" },
  m_referral_invite: { title: "Invite a Builder to Techperty", points: 50, cadence: "weekly" },
  m_campaign_charity: { title: "Support Roxtech Community Charity", points: 25, cadence: "weekly" },
};

/**
 * Claim audited points for completing a Daily/Weekly Mission
 */
export async function claimMissionAction(missionId: string, clientToken?: string) {
  if (missionId === "m_daily_login") {
    return claimDailyLoginAction(clientToken);
  }

  let user = clientToken ? await getCurrentUser(clientToken) : null;
  if (!user) user = await getCurrentUser();
  if (!user) {
    try {
      user = await requireUser();
    } catch {
      throw new Error("Please sign in to claim mission points.");
    }
  }
  if (!user) {
    throw new Error("Please sign in to claim mission points.");
  }

  const mission = MISSION_REWARDS_CATALOG[missionId];
  if (!mission) {
    throw new Error("Unknown mission.");
  }

  await ensureDatabaseSchema();
  await ensureUserLoyaltyAccount(user.id);

  const now = new Date();
  const periodKey =
    mission.cadence === "daily"
      ? now.toISOString().slice(0, 10)
      : mission.cadence === "weekly"
      ? `${now.getFullYear()}-W${Math.ceil((now.getDate() + now.getDay()) / 7)}`
      : "once";

  const sourceKey = `mission:${user.id}:${missionId}:${periodKey}`;
  const existing = await prisma.pointsLedger.findUnique({ where: { sourceKey } }).catch(() => null);
  if (existing) {
    return {
      success: true,
      alreadyClaimed: true,
      pointsAwarded: 0,
      message: "You have already claimed points for this mission in the current period.",
    };
  }

  const result = await awardPointsWithGrandChampionCheck(
    user.id,
    mission.points,
    `Mission completed: ${mission.title}`,
    sourceKey
  );

  try {
    revalidatePath("/workspace");
  } catch {}

  return {
    success: true,
    alreadyClaimed: false,
    pointsAwarded: result.awarded,
    message: `+${result.awarded} points awarded for "${mission.title}"!`,
  };
}

