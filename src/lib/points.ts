import { prisma } from "./prisma";
import { DAILY_LOGIN_POINTS, REWARD_CAP } from "@shared/rewards";

export const POINTS = {
  courseStart: 25,
  conversationStart: 5,
  dailyLogin: DAILY_LOGIN_POINTS,
  rewardCap: REWARD_CAP,
} as const;

export async function awardPointsCapped(
  userId: number,
  requested: number,
  reason: string,
  sourceKey: string
) {
  if (requested <= 0) return 0;

  try {
    const existingAward = await prisma.pointsLedger.findUnique({
      where: { sourceKey },
      select: { id: true },
    });
    if (existingAward) return 0;

    // Ensure points account exists
    let account = await prisma.pointsAccount.findUnique({
      where: { userId },
    });
    if (!account) {
      account = await prisma.pointsAccount.create({
        data: { userId, balance: 0, lifetimeEarned: 0 },
      });
    }

    const earnedSum = await prisma.pointsLedger.aggregate({
      where: { userId, amount: { gt: 0 } },
      _sum: { amount: true },
    });

    const lifetime = Math.min(
      REWARD_CAP,
      Math.max(
        Number(account.lifetimeEarned ?? 0),
        Number(earnedSum._sum.amount ?? 0),
        Number(account.balance ?? 0)
      )
    );

    const grant = Math.min(requested, Math.max(0, REWARD_CAP - lifetime));
    if (grant <= 0) return 0;

    await prisma.$transaction([
      prisma.pointsAccount.update({
        where: { userId },
        data: {
          balance: { increment: grant },
          lifetimeEarned: lifetime + grant,
        },
      }),
      prisma.pointsLedger.create({
        data: {
          userId,
          amount: grant,
          reason,
          sourceKey,
        },
      }),
    ]);

    return grant;
  } catch (error) {
    console.error("[Points] Failed to award points:", error);
    return 0;
  }
}

export async function awardDailyLogin(userId: number) {
  const day = new Date().toISOString().slice(0, 10);
  return awardPointsCapped(
    userId,
    DAILY_LOGIN_POINTS,
    "Daily login",
    `daily-login:${userId}:${day}`
  );
}
