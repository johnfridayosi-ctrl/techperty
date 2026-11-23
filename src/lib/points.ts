import { prisma } from "./prisma";
import { DAILY_LOGIN_POINTS, REWARD_CAP, REFERRAL_BONUS_POINTS } from "@shared/rewards";
import { awardPointsWithGrandChampionCheck } from "@/actions/rewards";

export const POINTS = {
  courseStart: 25,
  conversationStart: 5,
  dailyLogin: DAILY_LOGIN_POINTS,
  referralBonus: REFERRAL_BONUS_POINTS,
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
    const result = await awardPointsWithGrandChampionCheck(
      userId,
      requested,
      reason,
      sourceKey
    );
    return result.awarded;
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
