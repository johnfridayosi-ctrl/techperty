import { cookies, headers } from "next/headers";
import { prisma } from "./prisma";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export type SessionUser = {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  role: string;
  adminRole?: string;
  isOpportunityManager?: boolean;
  isSuspended?: boolean;
  membershipTier?: string;
  referralCode?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
};

export async function getCurrentUser(clientToken?: string): Promise<SessionUser | null> {
  try {
    let rawToken = clientToken;
    let cookieStore: any = null;
    try {
      cookieStore = await cookies();
      rawToken = cookieStore?.get(COOKIE_NAME)?.value || rawToken;
    } catch {
      // In asynchronous context outside request store or behind certain proxy environments
    }

    if (!rawToken) {
      try {
        const hdrs = await headers();
        const authHeader = hdrs?.get("authorization");
        if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
          rawToken = authHeader.slice(7).trim();
        }
      } catch {
        // Ignore outside request header context
      }
    }

    if (!rawToken) {
      return null;
    }

    const sessionToken = decodeURIComponent(rawToken).replace(/^"(.*)"$/, "$1").trim();
    if (!sessionToken) {
      return null;
    }

    // Session token can be openId, email, or user id
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { openId: sessionToken },
          { email: sessionToken },
          ...(isNaN(Number(sessionToken)) ? [] : [{ id: Number(sessionToken) }]),
        ],
      },
      select: {
        id: true,
        openId: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        lastSignedIn: true,
      },
    });

    if (!user) return null;

    // If session was recovered from clientToken and cookie was missing, re-persist cookie safely
    if (cookieStore && !cookieStore.get(COOKIE_NAME)?.value && user.openId) {
      try {
        cookieStore.set(COOKIE_NAME, user.openId, {
          maxAge: ONE_YEAR_MS / 1000,
          path: "/",
          httpOnly: false,
          sameSite: "lax",
          secure: false,
        });
      } catch {}
    }

    // Check if user is platform owner/super-admin
    const isOwner = user.email === "johnosifriday@gmail.com" || user.email === "johnfridayosi@gmail.com";
    let role = isOwner ? "admin" : user.role;
    let adminRole = isOwner ? "super_admin" : (role === "admin" ? "admin" : "member");
    let isOpportunityManager = isOwner || role === "admin" || adminRole === "opportunity_manager";
    let isSuspended = false;

    // Safely query membershipTier & referralCode without crashing if column is missing
    let membershipTier = "free";
    let referralCode = `ROX-${1000 + user.id}`;
    let emailVerified = false;
    let phoneVerified = false;
    try {
      const extraRows = await prisma.$queryRawUnsafe<any[]>(
        "SELECT membershipTier, referralCode, emailVerified, phoneVerified, isOpportunityManager, role, adminRole, isSuspended FROM users WHERE id = ? LIMIT 1",
        user.id
      );
      if (extraRows && extraRows[0]) {
        if (extraRows[0].membershipTier) membershipTier = extraRows[0].membershipTier;
        if (extraRows[0].referralCode && extraRows[0].referralCode !== "ROX-MEMBERSHIP") {
          referralCode = extraRows[0].referralCode;
        }
        if (extraRows[0].emailVerified) emailVerified = Boolean(extraRows[0].emailVerified);
        if (extraRows[0].phoneVerified) phoneVerified = Boolean(extraRows[0].phoneVerified);
        if (extraRows[0].isOpportunityManager !== undefined && extraRows[0].isOpportunityManager !== null) {
          isOpportunityManager = Boolean(extraRows[0].isOpportunityManager) || isOpportunityManager;
        }
        if (extraRows[0].adminRole && !isOwner) {
          adminRole = extraRows[0].adminRole;
        }
        if (extraRows[0].isSuspended !== undefined) {
          isSuspended = Boolean(extraRows[0].isSuspended);
        }
        if (extraRows[0].role && !isOwner) {
          role = extraRows[0].role;
        }
      }
    } catch (e) {}

    return {
      id: user.id,
      openId: user.openId,
      name: user.name,
      email: user.email,
      role,
      adminRole,
      isOpportunityManager,
      isSuspended,
      membershipTier,
      referralCode,
      emailVerified,
      phoneVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastSignedIn: user.lastSignedIn,
    };
  } catch (error) {
    console.error("[Session] Error retrieving current user:", error);
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Please login (10001)");
  }
  return user;
}

export function isAdminUser(
  user: Pick<SessionUser, "email" | "role" | "adminRole"> | null | undefined
): boolean {
  if (!user) return false;
  const isOwner = user.email === "johnosifriday@gmail.com" || user.email === "johnfridayosi@gmail.com";
  return Boolean(isOwner || user.role === "admin" || (user.adminRole && user.adminRole !== "member"));
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdminUser(user)) {
    throw new Error("You do not have required permission (10002)");
  }
  return user;
}
