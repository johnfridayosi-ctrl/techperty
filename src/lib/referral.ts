import { prisma } from "./prisma";

/**
 * Generates a clean, deterministic, collision-proof membership referral code
 * based on the member's permanent account ID / membership number.
 *
 * Example:
 * Member ID 1  -> Member #1001 -> ROX-1001
 * Member ID 42 -> Member #1042 -> ROX-1042
 */
export function formatUserReferralCode(userId: number): string {
  const memberNumber = 1000 + Number(userId);
  return `ROX-${memberNumber}`;
}

/**
 * Resolves any referral input into a valid referrer user record.
 * Supports:
 * - Full code: "ROX-1001" or "rox-1001"
 * - Prefix-less code: "ROX1001"
 * - Pure membership number: "1001" or "#1001"
 * - Legacy alphanumeric codes (e.g. "ROX-K7B2P")
 */
export async function findReferrerByCode(inputCode?: string | null): Promise<{
  id: number;
  name: string | null;
  email: string | null;
  referralCode: string | null;
} | null> {
  if (!inputCode) return null;
  const raw = inputCode.trim().toUpperCase();
  if (!raw) return null;

  // 1. Direct Prisma query on referralCode
  try {
    const directUser = await prisma.user.findFirst({
      where: { referralCode: raw },
      select: { id: true, name: true, email: true, referralCode: true },
    });
    if (directUser) return directUser;
  } catch {
    // If column missing or schema issue, continue with raw queries
  }

  // 2. Direct Raw SQL query (case-insensitive)
  try {
    const rawDirect = await prisma.$queryRawUnsafe<any[]>(
      "SELECT id, name, email, referralCode FROM users WHERE UPPER(referralCode) = ? LIMIT 1",
      raw
    );
    if (rawDirect && rawDirect[0]?.id) {
      return {
        id: Number(rawDirect[0].id),
        name: rawDirect[0].name || null,
        email: rawDirect[0].email || null,
        referralCode: rawDirect[0].referralCode || null,
      };
    }
  } catch {}

  // 3. Check without hyphen: if user entered "ROX1001" -> match "ROX-1001"
  if (raw.startsWith("ROX") && !raw.startsWith("ROX-")) {
    const withHyphen = `ROX-${raw.slice(3)}`;
    try {
      const match = await prisma.$queryRawUnsafe<any[]>(
        "SELECT id, name, email, referralCode FROM users WHERE UPPER(referralCode) = ? LIMIT 1",
        withHyphen
      );
      if (match && match[0]?.id) {
        return {
          id: Number(match[0].id),
          name: match[0].name || null,
          email: match[0].email || null,
          referralCode: match[0].referralCode || null,
        };
      }
    } catch {}
  }

  // 4. Pure membership number: if user entered "1001" or "#1001"
  const digitsOnly = raw.replace(/[^0-9]/g, "");
  if (digitsOnly.length >= 4) {
    const memNum = parseInt(digitsOnly, 10);
    // If membership number is >= 1001, userId = memNum - 1000
    if (!isNaN(memNum) && memNum > 1000) {
      const targetUserId = memNum - 1000;
      try {
        const userById = await prisma.user.findUnique({
          where: { id: targetUserId },
          select: { id: true, name: true, email: true, referralCode: true },
        });
        if (userById) return userById;
      } catch {}

      try {
        const memMatch = await prisma.$queryRawUnsafe<any[]>(
          "SELECT id, name, email, referralCode FROM users WHERE referralCode = ? OR id = ? LIMIT 1",
          `ROX-${memNum}`,
          targetUserId
        );
        if (memMatch && memMatch[0]?.id) {
          return {
            id: Number(memMatch[0].id),
            name: memMatch[0].name || null,
            email: memMatch[0].email || null,
            referralCode: memMatch[0].referralCode || null,
          };
        }
      } catch {}
    }
  }

  return null;
}

/**
 * Ensures a user's referral code is populated, standardized, and saved in the database.
 */
export async function ensureUserReferralCode(userId: number, currentCode?: string | null): Promise<string> {
  const targetCode = formatUserReferralCode(userId);

  // If already set and not the generic placeholder, return it
  if (currentCode && currentCode.trim() && currentCode.trim() !== "ROX-MEMBERSHIP") {
    return currentCode.trim();
  }

  try {
    await prisma.$executeRawUnsafe(
      "UPDATE users SET referralCode = ? WHERE id = ?",
      targetCode,
      userId
    );
  } catch (err) {
    console.warn("[Referral] Could not persist referralCode in MySQL:", err);
  }

  return targetCode;
}
